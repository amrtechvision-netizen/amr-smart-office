import { NextRequest, NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

export async function POST(request: NextRequest) {
  try {
    // 1. Verify Firebase Authentication
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authorization.substring(7);
    const decoded = await adminAuth.verifyIdToken(token);

    // 2. Verify Company Admin
    const adminSnapshot = await adminDb
      .collection("employees")
      .where("uid", "==", decoded.uid)
      .limit(1)
      .get();

    if (adminSnapshot.empty) {
      return NextResponse.json(
        { error: "Admin record not found" },
        { status: 403 }
      );
    }

    const admin = adminSnapshot.docs[0].data();

    if (
      admin.role !== "admin" ||
      admin.status !== "Active" ||
      !admin.companyId
    ) {
      return NextResponse.json(
        { error: "Company Admin access required" },
        { status: 403 }
      );
    }

    // 3. Read request details
    const body = await request.json();

    const { requestId, action } = body;

    if (
      typeof requestId !== "string" ||
      !["approve", "reject"].includes(action)
    ) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const requestRef = adminDb
      .collection("deviceChangeRequests")
      .doc(requestId);

    const result = await adminDb.runTransaction(async (transaction) => {
      const requestSnapshot = await transaction.get(requestRef);

      if (!requestSnapshot.exists) {
        throw new Error("REQUEST_NOT_FOUND");
      }

      const deviceRequest = requestSnapshot.data()!;

      // 4. Verify company ownership
      if (deviceRequest.companyId !== admin.companyId) {
        throw new Error("COMPANY_ACCESS_DENIED");
      }

      if (deviceRequest.status !== "Pending") {
        throw new Error("REQUEST_ALREADY_PROCESSED");
      }

      const employeeSnapshot = await adminDb
        .collection("employees")
        .where("uid", "==", deviceRequest.uid)
        .limit(1)
        .get();

      if (employeeSnapshot.empty) {
        throw new Error("EMPLOYEE_NOT_FOUND");
      }

      const employee = employeeSnapshot.docs[0].data();

      if (
        employee.role !== "employee" ||
        employee.status !== "Active" ||
        employee.companyId !== admin.companyId
      ) {
        throw new Error("EMPLOYEE_NOT_AUTHORIZED");
      }

      if (action === "reject") {
        transaction.update(requestRef, {
          status: "Rejected",
          rejectedAt: Timestamp.now(),
          rejectedBy: decoded.uid,
        });

        return "rejected";
      }

      // 5. Approve only the requested device
      const deviceRef = adminDb
        .collection("deviceRegistrations")
        .doc(deviceRequest.uid);

      const deviceSnapshot = await transaction.get(deviceRef);

      const requestedKey = deviceRequest.requestedPublicKey;

      if (
        !requestedKey?.x ||
        !requestedKey?.y ||
        deviceRequest.requestedKeyId !==
          `${requestedKey.x}.${requestedKey.y}`
      ) {
        throw new Error("INVALID_DEVICE_KEY");
      }

      // 6. Activate new device and revoke previous device
      transaction.set(deviceRef, {
        uid: deviceRequest.uid,
        companyId: employee.companyId,
        employeeId: employee.employeeId,
        publicKey: requestedKey,
        keyId: deviceRequest.requestedKeyId,
        status: "Active",
        registeredAt: Timestamp.now(),
        lastVerifiedAt: Timestamp.now(),
        previousKeyId: deviceSnapshot.exists
          ? deviceSnapshot.data()?.keyId || null
          : null,
        approvedBy: decoded.uid,
        approvedAt: Timestamp.now(),
      });

      // 7. Mark approval as consumed
      transaction.update(requestRef, {
        status: "Approved",
        approvedAt: Timestamp.now(),
        approvedBy: decoded.uid,
        consumed: true,
      });

      return "approved";
    });

    return NextResponse.json({
      success: true,
      status: result,
    });

  } catch (error: any) {
    console.error("Device Approval Error:", error);

    const messages: Record<string, number> = {
      REQUEST_NOT_FOUND: 404,
      COMPANY_ACCESS_DENIED: 403,
      REQUEST_ALREADY_PROCESSED: 409,
      EMPLOYEE_NOT_FOUND: 404,
      EMPLOYEE_NOT_AUTHORIZED: 403,
      INVALID_DEVICE_KEY: 400,
    };

    return NextResponse.json(
      {
        error: error.message || "Device approval failed",
      },
      {
        status: messages[error.message] || 500,
      }
    );
  }
}