import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  getAttendanceSettings,
} from "@/services/attendanceSettingsService";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

import {
  getCompanyShifts,
} from "@/services/shiftService";

import {
  getEmployeeById,
} from "@/services/employeeService";

import { MonthlyAttendanceDayType } from "./monthlyAttendanceService";

/* =========================================================
TYPES
========================================================= */

export type MonthlyAttendanceStatus =
  | "Present"
  | "Absent"
  | "Weekly Off"
  | "Holiday";

export interface MonthlyAttendanceRecord {
  dayType: string | null;
  date: string;
  day: string;

  status: MonthlyAttendanceStatus;

  firstPunchIn: Date | null;
  lastPunchOut: Date | null;

  workingMinutes: number;

  lateMinutes: number;
  earlyMinutes: number;

  overtimeMinutes: number;

  punchRecords: any[];
}

export interface MonthlyAttendanceSummary {
  present: number;
  absent: number;
  weeklyOff: number;
  holiday: number;

  totalWorkingMinutes: number;

  totalLateMinutes: number;
  totalEarlyMinutes: number;

  totalOvertimeMinutes: number;
}

interface Shift {
  id?: string;

  name?: string;
  shiftName?: string;

  startTime?: string;
  endTime?: string;

  gracePeriod?: number;
  graceMinutes?: number;

  lateGraceMinutes?: number;
  earlyGraceMinutes?: number;

  lateGrace?: number;
  earlyGrace?: number;

  breakDuration?: number;

  companyId?: string;

  status?: string;
}

interface AttendanceRecord {
  id: string;

  employeeId: string;
  companyId?: string;

  date: string;

  type:
    | "punch-in"
    | "punch-out";

  siteId?: string;
  siteName?: string;

  shiftId?: string;

  latitude?: number;
  longitude?: number;

  distanceFromSite?: number;

  createdAt?: any;
}

interface CompanyHoliday {
  id?: string;

  companyId?: string;

  date?: any;

  name?: string;

  type?: string;

  status?: string;

  updatedAt?: any;
}

/* =========================================================
BASIC HELPERS
========================================================= */

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/* =========================================================
DATE HELPERS
========================================================= */

function formatDate(
  year: number,
  month: number,
  day: number
) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseDateString(
  date: string
) {
  const [
    year,
    month,
    day,
  ] = date.split("-").map(Number);

  return new Date(
    year,
    month - 1,
    day
  );
}

function addDaysToDateString(
  date: string,
  days: number
) {
  const result =
    parseDateString(date);

  result.setDate(
    result.getDate() + days
  );

  return formatDate(
    result.getFullYear(),
    result.getMonth() + 1,
    result.getDate()
  );
}

function getDaysInMonth(
  year: number,
  month: number
) {
  return new Date(
    year,
    month,
    0
  ).getDate();
}

/* =========================================================
CURRENT DATE

Attendance can NEVER be generated
for a date after today.
========================================================= */

function getTodayDateString() {
  const today = new Date();

  return formatDate(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  );
}

/* =========================================================
NORMALIZE EMPLOYEE JOINING DATE
========================================================= */

function normalizeJoiningDate(
  value: any
): string | null {
  if (!value) {
    return null;
  }

  if (
    typeof value === "string"
  ) {
    const trimmed =
      value.trim();

    if (
      /^\d{4}-\d{2}-\d{2}$/.test(
        trimmed
      )
    ) {
      return trimmed;
    }

    const directMatch =
      trimmed.match(
        /^(\d{4})-(\d{2})-(\d{2})/
      );

    if (directMatch) {
      return `${directMatch[1]}-${directMatch[2]}-${directMatch[3]}`;
    }

    const parsed =
      new Date(trimmed);

    if (
      !Number.isNaN(
        parsed.getTime()
      )
    ) {
      return formatDate(
        parsed.getFullYear(),
        parsed.getMonth() + 1,
        parsed.getDate()
      );
    }

    return null;
  }

  if (
    value instanceof Date
  ) {
    if (
      Number.isNaN(
        value.getTime()
      )
    ) {
      return null;
    }

    return formatDate(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate()
    );
  }

  if (
    typeof value?.toDate ===
    "function"
  ) {
    const date =
      value.toDate();

    if (
      date instanceof Date &&
      !Number.isNaN(
        date.getTime()
      )
    ) {
      return formatDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      );
    }
  }

  if (
    typeof value?.seconds ===
    "number"
  ) {
    const date =
      new Date(
        value.seconds * 1000
      );

    if (
      !Number.isNaN(
        date.getTime()
      )
    ) {
      return formatDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      );
    }
  }

  return null;
}

/* =========================================================
TIMESTAMP
========================================================= */

function getDateFromTimestamp(
  timestamp: any
): Date | null {
  if (!timestamp) {
    return null;
  }

  if (
    typeof timestamp.toDate ===
    "function"
  ) {
    return timestamp.toDate();
  }

  if (
    typeof timestamp.toMillis ===
    "function"
  ) {
    return new Date(
      timestamp.toMillis()
    );
  }

  if (
    typeof timestamp.seconds ===
    "number"
  ) {
    return new Date(
      timestamp.seconds * 1000 +
        Math.floor(
          (timestamp.nanoseconds || 0) /
            1000000
        )
    );
  }

  if (
    timestamp instanceof Date
  ) {
    return timestamp;
  }

  if (
    typeof timestamp === "string"
  ) {
    const result =
      new Date(timestamp);

    if (
      !Number.isNaN(
        result.getTime()
      )
    ) {
      return result;
    }
  }

  return null;
}

/* =========================================================
HOLIDAY DATE NORMALIZER
========================================================= */

function normalizeHolidayDate(
  value: any
): string | null {
  if (!value) {
    return null;
  }

  if (
    typeof value === "string"
  ) {
    const trimmed =
      value.trim();

    if (
      /^\d{4}-\d{2}-\d{2}$/.test(
        trimmed
      )
    ) {
      return trimmed;
    }

    const directMatch =
      trimmed.match(
        /^(\d{4})-(\d{2})-(\d{2})/
      );

    if (directMatch) {
      return `${directMatch[1]}-${directMatch[2]}-${directMatch[3]}`;
    }

    const parsed =
      new Date(trimmed);

    if (
      !Number.isNaN(
        parsed.getTime()
      )
    ) {
      return formatDate(
        parsed.getFullYear(),
        parsed.getMonth() + 1,
        parsed.getDate()
      );
    }

    return null;
  }

  if (
    value instanceof Date
  ) {
    if (
      Number.isNaN(
        value.getTime()
      )
    ) {
      return null;
    }

    return formatDate(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate()
    );
  }

  if (
    typeof value?.toDate ===
    "function"
  ) {
    const date =
      value.toDate();

    if (
      date instanceof Date &&
      !Number.isNaN(
        date.getTime()
      )
    ) {
      return formatDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      );
    }
  }

  if (
    typeof value?.seconds ===
    "number"
  ) {
    const date =
      new Date(
        value.seconds * 1000
      );

    if (
      !Number.isNaN(
        date.getTime()
      )
    ) {
      return formatDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      );
    }
  }

  return null;
}

/* =========================================================
MINUTES
========================================================= */

function minutesBetween(
  start: Date,
  end: Date
) {
  return Math.max(
    0,
    Math.round(
      (end.getTime() -
        start.getTime()) /
        60000
    )
  );
}

function formatMinutes(
  minutes: number
) {
  const safe =
    Math.max(
      0,
      Number(minutes) || 0
    );

  const hours =
    Math.floor(
      safe / 60
    );

  const remaining =
    safe % 60;

  return `${hours}h ${pad(
    remaining
  )}m`;
}

/* =========================================================
SHIFT TIME
========================================================= */

function parseShiftTime(
  date: string,
  time?: string
): Date | null {
  if (!time) {
    return null;
  }

  const parts =
    time.split(":");

  if (parts.length < 2) {
    return null;
  }

  const hours =
    Number(parts[0]);

  const minutes =
    Number(parts[1]);

  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes)
  ) {
    return null;
  }

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  const result =
    parseDateString(date);

  result.setHours(
    hours,
    minutes,
    0,
    0
  );

  return result;
}

/* =========================================================
OVERNIGHT SHIFT
========================================================= */

function isOvernightShift(
  shift: Shift | null
) {
  if (
    !shift?.startTime ||
    !shift?.endTime
  ) {
    return false;
  }

  const start =
    parseShiftTime(
      "2000-01-01",
      shift.startTime
    );

  const end =
    parseShiftTime(
      "2000-01-01",
      shift.endTime
    );

  if (!start || !end) {
    return false;
  }

  return (
    end.getTime() <
    start.getTime()
  );
}

/* =========================================================
SHIFT START
========================================================= */

function getShiftStart(
  date: string,
  shift: Shift | null
) {
  if (
    !shift?.startTime
  ) {
    return null;
  }

  return parseShiftTime(
    date,
    shift.startTime
  );
}

/* =========================================================
SHIFT END
========================================================= */

function getShiftEnd(
  date: string,
  shift: Shift | null
) {
  if (
    !shift?.startTime ||
    !shift?.endTime
  ) {
    return null;
  }

  const result =
    parseShiftTime(
      date,
      shift.endTime
    );

  if (!result) {
    return null;
  }

  if (
    isOvernightShift(
      shift
    )
  ) {
    result.setDate(
      result.getDate() + 1
    );
  }

  return result;
}

/* =========================================================
GRACE
========================================================= */

function getLateGraceMinutes(
  shift: Shift | null
) {
  if (!shift) {
    return 0;
  }

  const value =
    shift.lateGraceMinutes ??
    shift.lateGrace ??
    shift.graceMinutes ??
    shift.gracePeriod ??
    0;

  const result =
    Number(value);

  if (
    !Number.isFinite(result) ||
    result < 0
  ) {
    return 0;
  }

  return result;
}

function getEarlyGraceMinutes(
  shift: Shift | null
) {
  if (!shift) {
    return 0;
  }

  const value =
    shift.earlyGraceMinutes ??
    shift.earlyGrace ??
    shift.graceMinutes ??
    shift.gracePeriod ??
    0;

  const result =
    Number(value);

  if (
    !Number.isFinite(result) ||
    result < 0
  ) {
    return 0;
  }

  return result;
}

/* =========================================================
LATE
========================================================= */

function calculateLateMinutes(
  date: string,
  firstPunchIn: Date | null,
  shift: Shift | null
) {
  if (
    !firstPunchIn ||
    !shift?.startTime
  ) {
    return 0;
  }

  const shiftStart =
    getShiftStart(
      date,
      shift
    );

  if (!shiftStart) {
    return 0;
  }

  const grace =
    getLateGraceMinutes(
      shift
    );

  const allowedStart =
    new Date(
      shiftStart.getTime() +
        grace * 60000
    );

  if (
    firstPunchIn <=
    allowedStart
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.round(
      (firstPunchIn.getTime() -
        shiftStart.getTime()) /
        60000
    )
  );
}

/* =========================================================
EARLY
========================================================= */

function calculateEarlyMinutes(
  date: string,
  lastPunchOut: Date | null,
  shift: Shift | null
) {
  if (
    !lastPunchOut ||
    !shift?.startTime ||
    !shift?.endTime
  ) {
    return 0;
  }

  const shiftEnd =
    getShiftEnd(
      date,
      shift
    );

  if (!shiftEnd) {
    return 0;
  }

  const grace =
    getEarlyGraceMinutes(
      shift
    );

  const allowedEnd =
    new Date(
      shiftEnd.getTime() -
        grace * 60000
    );

  if (
    lastPunchOut >=
    allowedEnd
  ) {
    return 0;
  }

  return Math.max(
    0,
    Math.round(
      (shiftEnd.getTime() -
        lastPunchOut.getTime()) /
        60000
    )
  );
}

/* =========================================================
OVERTIME CALCULATION

IMPORTANT RULE:

1. Actual late arrival is calculated
   without grace period.

2. Late arrival offsets extra work
   after scheduled shift end.

3. Only remaining adjusted minutes
   count as overtime.

4. Minimum overtime = 60 minutes.

5. OT must use strictly assigned shift.
========================================================= */

function calculateOvertimeMinutes(
  date: string,
  firstPunchIn: Date | null,
  lastPunchOut: Date | null,
  assignedShift: Shift | null
): number {
  /*
   * No valid punch-in or punch-out:
   * No overtime.
   */
  if (
    !firstPunchIn ||
    !lastPunchOut
  ) {
    return 0;
  }

  /*
   * No assigned shift:
   * No overtime.
   */
  if (
    !assignedShift?.startTime ||
    !assignedShift?.endTime
  ) {
    return 0;
  }

  const shiftStart =
    getShiftStart(
      date,
      assignedShift
    );

  const shiftEnd =
    getShiftEnd(
      date,
      assignedShift
    );

  if (
    !shiftStart ||
    !shiftEnd
  ) {
    return 0;
  }

  /*
   * Actual late arrival.
   *
   * Grace is deliberately NOT used
   * for overtime calculation.
   */
  const lateMinutes =
    firstPunchIn > shiftStart
      ? minutesBetween(
          shiftStart,
          firstPunchIn
        )
      : 0;

  /*
   * Extra work after scheduled
   * shift end.
   */
  const extraMinutes =
    lastPunchOut > shiftEnd
      ? minutesBetween(
          shiftEnd,
          lastPunchOut
        )
      : 0;

  /*
   * Late arrival offsets extra work.
   */
  const adjustedOvertime =
    Math.max(
      0,
      extraMinutes - lateMinutes
    );

  /*
   * Minimum 1 full hour OT.
   */
  if (
    adjustedOvertime < 60
  ) {
    return 0;
  }

  return adjustedOvertime;
}

/* =========================================================
SORT ATTENDANCE RECORDS
========================================================= */

function sortAttendanceRecords(
  records: AttendanceRecord[]
) {
  return [...records].sort(
    (a, b) => {
      const dateA =
        getDateFromTimestamp(
          a.createdAt
        );

      const dateB =
        getDateFromTimestamp(
          b.createdAt
        );

      if (
        !dateA ||
        !dateB
      ) {
        return 0;
      }

      return (
        dateA.getTime() -
        dateB.getTime()
      );
    }
  );
}

/* =========================================================
GET WORK DATE RECORDS
========================================================= */

function getRecordsForWorkDate(
  workDate: string,
  records: AttendanceRecord[],
  shift: Shift | null
) {
  const sameDayRecords =
    records.filter(
      (record) =>
        record.date ===
        workDate
    );

  if (
    !isOvernightShift(
      shift
    )
  ) {
    return sortAttendanceRecords(
      sameDayRecords
    );
  }

  const nextDate =
    addDaysToDateString(
      workDate,
      1
    );

  const nextDayPunchOuts =
    records.filter(
      (record) =>
        record.date ===
          nextDate &&
        record.type ===
          "punch-out"
    );

  return sortAttendanceRecords([
    ...sameDayRecords,
    ...nextDayPunchOuts,
  ]);
}

/* =========================================================
WORKING MINUTES
========================================================= */

function calculateWorkingMinutes(
  records: AttendanceRecord[]
) {
  let total = 0;

  let openPunchIn:
    | Date
    | null = null;

  for (
    const record of records
  ) {
    const timestamp =
      getDateFromTimestamp(
        record.createdAt
      );

    if (!timestamp) {
      continue;
    }

    if (
      record.type ===
      "punch-in"
    ) {
      if (!openPunchIn) {
        openPunchIn =
          timestamp;
      }

      continue;
    }

    if (
      record.type ===
        "punch-out" &&
      openPunchIn
    ) {
      total +=
        minutesBetween(
          openPunchIn,
          timestamp
        );

      openPunchIn = null;
    }
  }

  return total;
}

/* =========================================================
FIRST PUNCH IN
========================================================= */

function getFirstPunchIn(
  records: AttendanceRecord[]
) {
  for (
    const record of records
  ) {
    if (
      record.type !==
      "punch-in"
    ) {
      continue;
    }

    const timestamp =
      getDateFromTimestamp(
        record.createdAt
      );

    if (timestamp) {
      return timestamp;
    }
  }

  return null;
}

/* =========================================================
LAST PUNCH OUT
========================================================= */

function getLastPunchOut(
  records: AttendanceRecord[]
) {
  for (
    let index =
      records.length - 1;
    index >= 0;
    index--
  ) {
    const record =
      records[index];

    if (
      record.type !==
      "punch-out"
    ) {
      continue;
    }

    const timestamp =
      getDateFromTimestamp(
        record.createdAt
      );

    if (timestamp) {
      return timestamp;
    }
  }

  return null;
}

/* =========================================================
RESOLVE EMPLOYEE SHIFT

Existing attendance shift resolution.
Fallback is retained for existing
attendance calculations only.
========================================================= */

async function resolveEmployeeShift(
  assignment: any,
  fallbackShift?: any
): Promise<Shift | null> {
  const companyId =
    assignment?.companyId;

  const shiftId =
    assignment?.shiftId;

  if (
    !companyId ||
    !shiftId
  ) {
    return (
      fallbackShift ||
      null
    );
  }

  try {
    const shifts =
      await getCompanyShifts(
        companyId
      );

    const assignedShift =
      shifts.find(
        (item: any) =>
          item.id ===
          shiftId
      );

    if (assignedShift) {
      return assignedShift;
    }

    console.warn(
      "Assigned employee shift was not found."
    );
  } catch (error) {
    console.error(
      "Failed to resolve assigned shift:",
      error
    );
  }

  return (
    fallbackShift ||
    null
  );
}

/* =========================================================
RESOLVE STRICTLY ASSIGNED SHIFT FOR OT

IMPORTANT:

Overtime never uses the manual
fallback shift.

Only employeeAssignments.shiftId
is accepted as the OT shift source.
========================================================= */

async function resolveAssignedShift(
  assignment: any
): Promise<Shift | null> {
  const companyId =
    assignment?.companyId;

  const shiftId =
    assignment?.shiftId;

  if (
    !companyId ||
    !shiftId
  ) {
    console.warn(
      "Overtime disabled: assigned company or shift is missing."
    );

    return null;
  }

  try {
  const shifts = await getCompanyShifts(companyId);

  const assignedShift = shifts.find(
    (item: any) => item.id === shiftId
  ) as Shift | undefined;

  if (!assignedShift) {
    console.warn(
      "Overtime disabled: assigned shift was not found."
    );

    return null;
  }

  if (!assignedShift.startTime || !assignedShift.endTime) {
    console.warn(
      "Overtime disabled: assigned shift timings are missing."
    );

    return null;
  }


    return assignedShift as Shift;
  } catch (error) {
    console.error(
      "Failed to resolve strictly assigned overtime shift:",
      error
    );

    return null;
  }
}

/* =========================================================
LOAD ATTENDANCE
========================================================= */

async function loadAttendanceRecords(
  employeeId: string,
  startDate: string,
  endDate: string
) {
  if (
    !employeeId ||
    !startDate ||
    !endDate ||
    startDate > endDate
  ) {
    return [];
  }

  const attendanceQuery =
    query(
      collection(
        db,
        "attendance"
      ),

      where(
        "employeeId",
        "==",
        employeeId
      ),

      where(
        "date",
        ">=",
        startDate
      ),

      where(
        "date",
        "<=",
        endDate
      )
    );

  const snapshot =
    await getDocs(
      attendanceQuery
    );

  return snapshot.docs.map(
    (document) =>
      ({
        id: document.id,
        ...document.data(),
      } as AttendanceRecord)
  );
}

/* =========================================================
LOAD HOLIDAYS FROM ATTENDANCE SETTINGS
========================================================= */

async function loadCompanyHolidayRecords(
  companyId: string
): Promise<CompanyHoliday[]> {
  if (!companyId) {
    return [];
  }

  try {
    const settings =
      await getAttendanceSettings(
        companyId
      );

    const holidays =
      Array.isArray(
        settings?.holidays
      )
        ? settings.holidays
        : [];

    const normalized =
      holidays
        .map(
          (holiday: any) => {
            const normalizedDate =
              normalizeHolidayDate(
                holiday?.date ??
                  holiday?.holidayDate ??
                  holiday?.startDate
              );

            return {
              ...holiday,

              id:
                holiday?.id,

              companyId:
                holiday?.companyId ??
                companyId,

              date:
                normalizedDate ??
                undefined,

              name:
                holiday?.name ??
                holiday?.holidayName ??
                holiday?.title ??
                "Holiday",

              type:
                holiday?.type,

              status:
                holiday?.status,
            };
          }
        )
        .filter(
          (
            holiday: CompanyHoliday
          ) =>
            Boolean(
              holiday.date
            )
        );

    return normalized;
  } catch (error) {
    console.error(
      "Failed to load holidays from attendance settings:",
      error
    );

    return [];
  }
}

/* =========================================================
EMPTY MONTH RESULT
========================================================= */

function createEmptyMonthlyResult(
  year: number,
  month: number
) {
  const emptySummary:
    MonthlyAttendanceSummary =
    {
      present: 0,

      absent: 0,

      weeklyOff: 0,

      holiday: 0,

      totalWorkingMinutes:
        0,

      totalLateMinutes:
        0,

      totalEarlyMinutes:
        0,

      totalOvertimeMinutes:
        0,
    };

  return {
    records:
      [] as MonthlyAttendanceRecord[],

    summary:
      emptySummary,

    totalDays:
      0,

    month,

    year,

    formattedTotalWorkingHours:
      formatMinutes(0),

    formattedTotalOvertimeHours:
      formatMinutes(0),
  };
}

/* =========================================================
GET MONTH ATTENDANCE
========================================================= */

export async function getMonthlyAttendance(
  employeeId: string,
  year: number,
  month: number,
  shift?: any
) {
  /* =======================================================
  BASIC VALIDATION
  ======================================================= */

  if (
    typeof employeeId !==
      "string" ||
    !employeeId.trim()
  ) {
    throw new Error(
      "Employee ID is required."
    );
  }

  const safeEmployeeId =
    employeeId.trim();

  if (
    !Number.isInteger(year) ||
    year < 2000 ||
    year > 2100
  ) {
    throw new Error(
      "Invalid year."
    );
  }

  if (
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new Error(
      "Invalid month."
    );
  }

  /* =======================================================
  LOAD EMPLOYEE
  ======================================================= */

  const employee =
    await getEmployeeById(
      safeEmployeeId
    );

  if (!employee) {
    throw new Error(
      "Employee not found."
    );
  }

  const joiningDate =
    normalizeJoiningDate(
      (employee as any)
        ?.joiningDate
    );

  /* =======================================================
  MONTH RANGE
  ======================================================= */

  const monthStartDate =
    formatDate(
      year,
      month,
      1
    );

  const lastDay =
    getDaysInMonth(
      year,
      month
    );

  const monthEndDate =
    formatDate(
      year,
      month,
      lastDay
    );

  /* =======================================================
  TODAY
  ======================================================= */

  const todayDate =
    getTodayDateString();

  const today =
    parseDateString(
      todayDate
    );

  const currentYear =
    today.getFullYear();

  const currentMonth =
    today.getMonth() + 1;

  const isFutureYear =
    year >
    currentYear;

  const isPastYear =
    year <
    currentYear;

  const isFutureMonth =
    year ===
      currentYear &&
    month >
      currentMonth;

  const isPastMonth =
    year ===
      currentYear &&
    month <
      currentMonth;

  const isCurrentMonth =
    year ===
      currentYear &&
    month ===
      currentMonth;

  const isFuturePeriod =
    isFutureYear ||
    isFutureMonth;

  if (
    isFuturePeriod
  ) {
    return createEmptyMonthlyResult(
      year,
      month
    );
  }

  /* =======================================================
  EFFECTIVE START DATE
  ======================================================= */

  let effectiveStartDate =
    monthStartDate;

  if (
    joiningDate &&
    joiningDate >
      effectiveStartDate
  ) {
    effectiveStartDate =
      joiningDate;
  }

  /* =======================================================
  EMPLOYEE JOINS AFTER SELECTED MONTH
  ======================================================= */

  if (
    joiningDate &&
    joiningDate >
      monthEndDate
  ) {
    return createEmptyMonthlyResult(
      year,
      month
    );
  }

  /* =======================================================
  EMPLOYEE JOINING DATE ITSELF IS FUTURE
  ======================================================= */

  if (
    joiningDate &&
    joiningDate >
      todayDate
  ) {
    return createEmptyMonthlyResult(
      year,
      month
    );
  }

  /* =======================================================
  EFFECTIVE END DATE
  ======================================================= */

  let effectiveEndDate =
    monthEndDate;

  if (
    isCurrentMonth
  ) {
    effectiveEndDate =
      todayDate;
  }

  if (
    effectiveEndDate >
      todayDate
  ) {
    effectiveEndDate =
      todayDate;
  }

  /* =======================================================
  FINAL RANGE VALIDATION
  ======================================================= */

  if (
    effectiveStartDate >
    effectiveEndDate
  ) {
    return createEmptyMonthlyResult(
      year,
      month
    );
  }

  /* =======================================================
  EMPLOYEE ASSIGNMENT
  ======================================================= */

  const assignment =
    await getEmployeeAssignment(
      safeEmployeeId
    );

  if (!assignment) {
    throw new Error(
      "Employee assignment not found."
    );
  }

  const companyId =
    (assignment as any)
      ?.companyId;

  if (
    typeof companyId !==
      "string" ||
    !companyId.trim()
  ) {
    throw new Error(
      "Employee company information not found."
    );
  }

  const safeCompanyId =
    companyId.trim();

  /* =======================================================
  ASSIGNED SHIFT

  effectiveShift:
  Existing attendance calculations.

  overtimeShift:
  Strictly assigned shift only.
  No fallback is allowed for OT.
  ======================================================= */

  const effectiveShift =
    await resolveEmployeeShift(
      assignment,
      shift
    );

  const overtimeShift =
    await resolveAssignedShift(
      assignment
    );

  /* =======================================================
  LOAD ATTENDANCE
  ======================================================= */

  let attendance:
    AttendanceRecord[] = [];

  const overnight =
    isOvernightShift(
      effectiveShift
    );

  const queryStartDate =
    overnight
      ? addDaysToDateString(
          effectiveStartDate,
          -1
        )
      : effectiveStartDate;

  const queryEndDate =
    overnight
      ? addDaysToDateString(
          effectiveEndDate,
          1
        )
      : effectiveEndDate;

  const safeQueryEndDate =
    queryEndDate >
      todayDate
      ? todayDate
      : queryEndDate;

  if (
    queryStartDate <=
      safeQueryEndDate &&
    safeEmployeeId
  ) {
    attendance =
      await loadAttendanceRecords(
        safeEmployeeId,
        queryStartDate,
        safeQueryEndDate
      );
  }

  /* =======================================================
  EXTRA ATTENDANCE SAFETY
  ======================================================= */

  attendance =
    attendance.filter(
      (record) => {
        if (
          !record?.date
        ) {
          return false;
        }

        if (
          record.date >
          todayDate
        ) {
          return false;
        }

        if (
          overnight
        ) {
          const allowedStart =
            addDaysToDateString(
              effectiveStartDate,
              -1
            );

          const allowedEnd =
            addDaysToDateString(
              effectiveEndDate,
              1
            );

          return (
            record.date >=
              allowedStart &&
            record.date <=
              allowedEnd
          );
        }

        return (
          record.date >=
            effectiveStartDate &&
          record.date <=
            effectiveEndDate
        );
      }
    );

  /* =======================================================
  LOAD ATTENDANCE SETTINGS
  ======================================================= */

  let weeklyOffDays:
    number[] = [
      0,
      6,
    ];

  try {
    const settings =
      await getAttendanceSettings(
        safeCompanyId
      );

    if (
      Array.isArray(
        settings?.weeklyOff
      )
    ) {
      weeklyOffDays =
        settings.weeklyOff
          .map(
            (value: any) =>
              Number(value)
          )
          .filter(
            (value: number) =>
              Number.isInteger(
                value
              ) &&
              value >= 0 &&
              value <= 6
          );
    }
  } catch (error) {
    console.error(
      "Failed to load attendance settings:",
      error
    );
  }

  /* =======================================================
  LOAD HOLIDAYS
  ======================================================= */

  const holidays =
    await loadCompanyHolidayRecords(
      safeCompanyId
    );

  /* =======================================================
  DEBUG
  ======================================================= */

  console.log(
    "========== MONTHLY ATTENDANCE DEBUG =========="
  );

  console.log(
    "Employee ID:",
    safeEmployeeId
  );

  console.log(
    "Joining Date:",
    joiningDate
  );

  console.log(
    "Company ID:",
    safeCompanyId
  );

  console.log(
    "Requested Month:",
    year,
    month
  );

  console.log(
    "Month Start:",
    monthStartDate
  );

  console.log(
    "Month End:",
    monthEndDate
  );

  console.log(
    "Today:",
    todayDate
  );

  console.log(
    "Effective Start:",
    effectiveStartDate
  );

  console.log(
    "Effective End:",
    effectiveEndDate
  );

  console.log(
    "Is Past Month:",
    isPastMonth
  );

  console.log(
    "Is Current Month:",
    isCurrentMonth
  );

  console.log(
    "Is Future Period:",
    isFuturePeriod
  );

  console.log(
    "Weekly Off Days:",
    weeklyOffDays
  );

  console.log(
    "Overtime Assigned Shift:",
    overtimeShift?.id ?? null
  );

  console.log(
    "=============================================="
  );

  /* =======================================================
  MONTH BUILD
  ======================================================= */

  const records:
    MonthlyAttendanceRecord[] =
    [];

  let present = 0;

  let absent = 0;

  let weeklyOff = 0;

  let holiday = 0;

  let totalWorkingMinutes =
    0;

  let totalLateMinutes =
    0;

  let totalEarlyMinutes =
    0;

  let totalOvertimeMinutes =
    0;

  /* =======================================================
  LOOP ONLY VALID DATE RANGE
  ======================================================= */

  let currentDate =
    effectiveStartDate;

  while (
    currentDate <=
    effectiveEndDate
  ) {
    if (
      currentDate >
      todayDate
    ) {
      break;
    }

    const date =
      currentDate;

    const dateObject =
      parseDateString(
        date
      );

    const dayName =
      dateObject.toLocaleDateString(
        "en-US",
        {
          weekday:
            "short",
        }
      );

    /* =====================================================
    WORK DATE RECORDS
    ===================================================== */

    const dayRecords =
      getRecordsForWorkDate(
        date,
        attendance,
        effectiveShift
      );

    /* =====================================================
    FIND HOLIDAY
    ===================================================== */

    const holidayRecord =
      holidays.find(
        (
          item: CompanyHoliday
        ) => {
          const holidayDate =
            normalizeHolidayDate(
              item.date
            );

          return (
            holidayDate ===
            date
          );
        }
      );

    /* =====================================================
    CALENDAR DESIGNATION
    ===================================================== */

    const dayOfWeek =
      dateObject.getDay();

    const isWeeklyOff =
      weeklyOffDays.includes(
        dayOfWeek
      );

    const isHoliday =
      Boolean(
        holidayRecord
      );

    /* =====================================================
    NO PUNCH + HOLIDAY
    ===================================================== */

    if (
      dayRecords.length === 0 &&
      isHoliday
    ) {
      holiday++;

      records.push({
        date,

        day:
          dayName,

        status:
          "Holiday",

        dayType:
          "Holiday",

        firstPunchIn:
          null,

        lastPunchOut:
          null,

        workingMinutes:
          0,

        lateMinutes:
          0,

        earlyMinutes:
          0,

        overtimeMinutes:
          0,

        punchRecords:
          [],
      });

      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    NO PUNCH + WEEKLY OFF
    ===================================================== */

    if (
      dayRecords.length === 0 &&
      isWeeklyOff
    ) {
      weeklyOff++;

      records.push({
        date,

        day:
          dayName,

        status:
          "Weekly Off",

        dayType:
          "Weekly Off",

        firstPunchIn:
          null,

        lastPunchOut:
          null,

        workingMinutes:
          0,

        lateMinutes:
          0,

        earlyMinutes:
          0,

        overtimeMinutes:
          0,

        punchRecords:
          [],
      });

      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    NO PUNCH + NORMAL WORKING DAY
    ===================================================== */

    if (
      dayRecords.length === 0
    ) {
      absent++;

      records.push({
        date,

        day:
          dayName,

        status:
          "Absent",

        dayType:
          null,

        firstPunchIn:
          null,

        lastPunchOut:
          null,

        workingMinutes:
          0,

        lateMinutes:
          0,

        earlyMinutes:
          0,

        overtimeMinutes:
          0,

        punchRecords:
          [],
      });

      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    PUNCH EXISTS

    Worked on Weekly Off / Holiday:
    status remains Present.
    Calendar designation is retained.
    ===================================================== */

    const dayType:
      MonthlyAttendanceDayType =
      isHoliday
        ? "Holiday"
        : isWeeklyOff
        ? "Weekly Off"
        : null;

    /* =====================================================
    FIRST / LAST PUNCH
    ===================================================== */

    const firstPunchIn =
      getFirstPunchIn(
        dayRecords
      );

    const lastPunchOut =
      getLastPunchOut(
        dayRecords
      );

    /* =====================================================
    WORKING MINUTES
    ===================================================== */

    const workingMinutes =
      calculateWorkingMinutes(
        dayRecords
      );

    /* =====================================================
    LATE
    ===================================================== */

    const lateMinutes =
      calculateLateMinutes(
        date,
        firstPunchIn,
        effectiveShift
      );

    /* =====================================================
    EARLY
    ===================================================== */

    const earlyMinutes =
      calculateEarlyMinutes(
        date,
        lastPunchOut,
        effectiveShift
      );

    /* =====================================================
    OVERTIME

    Only strictly assigned shift
    is used for overtime.
    ===================================================== */

    const overtimeMinutes =
      calculateOvertimeMinutes(
        date,
        firstPunchIn,
        lastPunchOut,
        overtimeShift
      );

    /* =====================================================
    PRESENT
    ===================================================== */

    present++;

    totalWorkingMinutes +=
      workingMinutes;

    totalLateMinutes +=
      lateMinutes;

    totalEarlyMinutes +=
      earlyMinutes;

    totalOvertimeMinutes +=
      overtimeMinutes;

    /* =====================================================
    RECORD
    ===================================================== */

    records.push({
      date,

      day:
        dayName,

      status:
        "Present",

      dayType,

      firstPunchIn,

      lastPunchOut,

      workingMinutes,

      lateMinutes,

      earlyMinutes,

      overtimeMinutes,

      punchRecords:
        dayRecords,
    });

    currentDate =
      addDaysToDateString(
        currentDate,
        1
      );
  }

  /* =======================================================
  FINAL SAFETY FILTER
  ======================================================= */

  const safeRecords =
    records.filter(
      (record) => {
        if (
          !record?.date
        ) {
          return false;
        }

        if (
          record.date <
          effectiveStartDate
        ) {
          return false;
        }

        if (
          record.date >
          effectiveEndDate
        ) {
          return false;
        }

        if (
          record.date >
          todayDate
        ) {
          return false;
        }

        return true;
      }
    );

  /* =======================================================
  REBUILD SUMMARY FROM FINAL RECORDS
  ======================================================= */

  present = 0;

  absent = 0;

  weeklyOff = 0;

  holiday = 0;

  totalWorkingMinutes = 0;

  totalLateMinutes = 0;

  totalEarlyMinutes = 0;

  totalOvertimeMinutes = 0;

  for (
    const record of safeRecords
  ) {
    if (
      record.status ===
      "Present"
    ) {
      present++;
    }

    if (
      record.status ===
      "Absent"
    ) {
      absent++;
    }

    if (
      record.status ===
      "Weekly Off"
    ) {
      weeklyOff++;
    }

    if (
      record.status ===
      "Holiday"
    ) {
      holiday++;
    }

    /*
     * Worked on Weekly Off / Holiday:
     * retain both Present and designation.
     */
    if (
      record.status === "Present" &&
      record.dayType === "Weekly Off"
    ) {
      weeklyOff++;
    }

    if (
      record.status === "Present" &&
      record.dayType === "Holiday"
    ) {
      holiday++;
    }

    totalWorkingMinutes +=
      Number(
        record.workingMinutes ||
          0
      );

    totalLateMinutes +=
      Number(
        record.lateMinutes ||
          0
      );

    totalEarlyMinutes +=
      Number(
        record.earlyMinutes ||
          0
      );

    totalOvertimeMinutes +=
      Number(
        record.overtimeMinutes ||
          0
      );
  }

  /* =======================================================
  SUMMARY
  ======================================================= */

  const summary:
    MonthlyAttendanceSummary =
    {
      present,

      absent,

      weeklyOff,

      holiday,

      totalWorkingMinutes,

      totalLateMinutes,

      totalEarlyMinutes,

      totalOvertimeMinutes,
    };

  /* =======================================================
  RETURN
  ======================================================= */

  return {
    records:
      safeRecords,

    summary,

    totalDays:
      safeRecords.length,

    month,

    year,

    formattedTotalWorkingHours:
      formatMinutes(
        totalWorkingMinutes
      ),

    formattedTotalOvertimeHours:
      formatMinutes(
        totalOvertimeMinutes
      ),
  };
}