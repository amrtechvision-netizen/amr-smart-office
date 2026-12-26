import { NextResponse } from "next/server";
import {
  adminDb,
  adminMessaging,
} from "@/lib/firebaseAdmin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TIME_ZONE = "Asia/Kolkata";

type NotificationType = "punch-in" | "punch-out";

function getIndiaDateTime() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value || "";

  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    time: `${get("hour")}:${get("minute")}`,
  };
}

function getTimestampValue(value: any): number {
  if (!value) return 0;

  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }

  if (typeof value.seconds === "number") {
    return value.seconds * 1000;
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  return 0;
}

function createLogId(
  employeeId: string,
  date: string,
  shiftId: string,
  type: NotificationType,
  assignmentUpdatedAt: number,
  shiftUpdatedAt: number
) {
  return [
    employeeId,
    date,
    shiftId,
    type,
    assignmentUpdatedAt,
    shiftUpdatedAt,
  ]
    .join("_")
    .replace(/[^a-zA-Z0-9_-]/g, "_");
}

async function sendShiftNotification(
  employee: any,
  employeeId: string,
  shift: any,
  assignment: any,
  date: string,
  type: NotificationType
) {
  const tokens: string[] = Array.isArray(employee.fcmTokens)
    ? employee.fcmTokens.filter(
        (token: unknown): token is string =>
          typeof token === "string" && token.length > 0
      )
    : [];

  if (tokens.length === 0) {
    return {
      sent: false,
      reason: "No FCM tokens registered",
    };
  }

  const assignmentUpdatedAt = getTimestampValue(
    assignment.updatedAt
  );

  const shiftUpdatedAt = getTimestampValue(
    shift.updatedAt
  );

  const logId = createLogId(
    employeeId,
    date,
    shift.id,
    type,
    assignmentUpdatedAt,
    shiftUpdatedAt
  );

  const logRef = adminDb
    .collection("shiftNotificationLogs")
    .doc(logId);

  /*
   * Atomic log creation prevents duplicate
   * notifications from simultaneous cron requests.
   */
  try {
    await logRef.create({
      employeeId,
      companyId: employee.companyId,
      shiftId: shift.id,
      type,
      date,
      status: "processing",
      createdAt: new Date(),
    });
  } catch {
    return {
      sent: false,
      reason: "Already processed",
    };
  }

  const isPunchIn = type === "punch-in";

  const title = isPunchIn
    ? "Shift Started"
    : "Shift Ending";

  const body = isPunchIn
    ? "Your shift has started. Please Punch In."
    : "Your shift is ending. Please Punch Out.";

  try {
    const response = await adminMessaging.sendEachForMulticast({
      tokens,

      notification: {
        title,
        body,
      },

      data: {
        type,
        employeeId,
        shiftId: shift.id,
        date,
        url: "/employee/attendance",
      },

      webpush: {
        notification: {
          title,
          body,
          icon: "/icons/icon-192x192.png",
          badge: "/icons/icon-192x192.png",
          tag: `${employeeId}-${date}-${type}`,
          renotify: false,
        },

        fcmOptions: {
          link: "/employee/attendance",
        },
      },
    });

    await logRef.update({
      status: "sent",
      successCount: response.successCount,
      failureCount: response.failureCount,
      sentAt: new Date(),
    });

    return {
      sent: response.successCount > 0,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    await logRef.delete();
    throw error;
  }
}

export async function GET(request: Request) {
  try {
    /*
     * CRON SECURITY
     */
    const secret = process.env.CRON_SECRET;

    if (!secret) {
      console.error("CRON_SECRET is not configured.");

      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const authorization =
      request.headers.get("authorization");

    if (authorization !== `Bearer ${secret}`) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    /*
     * CURRENT INDIA DATE AND TIME
     */
    const { date, time } = getIndiaDateTime();

    /*
     * LOAD EMPLOYEES
     */
    const employeesSnapshot = await adminDb
      .collection("employees")
      .where("role", "==", "employee")
      .get();

    let notificationsSent = 0;
    let employeesChecked = 0;
    let employeesSkipped = 0;

    for (const employeeDoc of employeesSnapshot.docs) {
      try {
        const employeeId = employeeDoc.id;
        const employee = employeeDoc.data();

        /*
         * Only active employees.
         */
        if (
          employee.status &&
          employee.status !== "Active"
        ) {
          employeesSkipped++;
          continue;
        }

        employeesChecked++;

        /*
         * CURRENT ADMIN-ASSIGNED EMPLOYEE SHIFT
         *
         * No employee-selected shift.
         * No fallback shift.
         */
        const assignmentDoc = await adminDb
          .collection("employeeAssignments")
          .doc(employeeId)
          .get();

        if (!assignmentDoc.exists) {
          employeesSkipped++;
          continue;
        }

        const assignment = assignmentDoc.data();

        if (
          !assignment?.companyId ||
          !assignment?.shiftId
        ) {
          employeesSkipped++;
          continue;
        }

        /*
         * TENANT VALIDATION
         */
        if (
          !employee.companyId ||
          employee.companyId !== assignment.companyId
        ) {
          employeesSkipped++;
          continue;
        }

        /*
         * LOAD ASSIGNED SHIFT
         */
        const shiftDoc = await adminDb
          .collection("shifts")
          .doc(assignment.shiftId)
          .get();

        if (!shiftDoc.exists) {
          employeesSkipped++;
          continue;
        }

        const shift: any = {
  id: shiftDoc.id,
  ...shiftDoc.data(),
};

        /*
         * Verify shift belongs to same company
         * and is active.
         */
        if (
          shift.companyId !== assignment.companyId ||
          shift.status !== "Active"
        ) {
          employeesSkipped++;
          continue;
        }

        /*
         * CHECK SHIFT START / END TIME
         */
        let notificationType: NotificationType | null = null;

        if (shift.startTime === time) {
          notificationType = "punch-in";
        } else if (shift.endTime === time) {
          notificationType = "punch-out";
        }

        if (!notificationType) {
          continue;
        }

        /*
         * LOAD EMPLOYEE ATTENDANCE
         *
         * Fetch by employeeId and sort locally.
         * This avoids requiring a composite
         * employeeId + createdAt index.
         */
        const attendanceSnapshot = await adminDb
          .collection("attendance")
          .where("employeeId", "==", employeeId)
          .get();

        const attendanceRecords = attendanceSnapshot.docs
          .map((attendanceDoc) => attendanceDoc.data())
          .sort(
            (a, b) =>
              getTimestampValue(b.createdAt) -
              getTimestampValue(a.createdAt)
          );

        const latestAttendance =
          attendanceRecords[0] || null;

        /*
         * CHECK WHETHER LATEST ATTENDANCE
         * BELONGS TO THE CURRENT ASSIGNED SHIFT.
         */
        const isSameAssignedShift =
          latestAttendance?.shiftId === assignment.shiftId;

        /*
         * PUNCH IN REMINDER
         *
         * If already punched in for this shift,
         * do not send another reminder.
         */
        if (
          notificationType === "punch-in" &&
          isSameAssignedShift &&
          latestAttendance?.type === "punch-in"
        ) {
          continue;
        }

        /*
         * PUNCH OUT REMINDER
         *
         * Send only when employee is currently
         * punched in for this assigned shift.
         */
        if (
          notificationType === "punch-out" &&
          (
            !isSameAssignedShift ||
            latestAttendance?.type !== "punch-in"
          )
        ) {
          continue;
        }

        /*
         * SEND NOTIFICATION
         */
        const result = await sendShiftNotification(
          employee,
          employeeId,
          shift,
          assignment,
          date,
          notificationType
        );

        if (result.sent) {
          notificationsSent++;
        }
      } catch (employeeError) {
        console.error(
          `Shift notification failed for employee ${employeeDoc.id}:`,
          employeeError
        );

        employeesSkipped++;
        continue;
      }
    }

    return NextResponse.json({
      success: true,
      date,
      time,
      timezone: TIME_ZONE,
      employeesChecked,
      employeesSkipped,
      notificationsSent,
    });
  } catch (error) {
    console.error(
      "Shift notification scheduler error:",
      error
    );

    return NextResponse.json(
      { error: "Notification scheduler failed" },
      { status: 500 }
    );
  }
}