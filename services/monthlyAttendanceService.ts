import {
  collection,
  getDocs,
  query,
  where,
  doc,
  getDoc,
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

/* =========================================================
TYPES
========================================================= */

export type MonthlyAttendanceStatus =
  | "Present"
  | "Absent"
  | "Weekly Off"
  | "Holiday";

export type MonthlyAttendanceDayType =
  | "Weekly Off"
  | "Holiday"
  | null;

export interface MonthlyAttendanceRecord {
  date: string;
  day: string;

  status: MonthlyAttendanceStatus;

  /*
   * Important:
   *
   * If employee works on Weekly Off:
   *
   * status = "Present"
   * dayType = "Weekly Off"
   *
   * If employee works on Holiday:
   *
   * status = "Present"
   * dayType = "Holiday"
   *
   * This preserves both information.
   */
  dayType: MonthlyAttendanceDayType;

  firstPunchIn: Date | null;
  lastPunchOut: Date | null;

  workingMinutes: number;

  lateMinutes: number;
  earlyMinutes: number;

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

function getTodayDateString() {
  const today = new Date();

  return formatDate(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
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
DATE COMPARISON
========================================================= */

function compareDateStrings(
  first: string,
  second: string
) {
  if (first < second) {
    return -1;
  }

  if (first > second) {
    return 1;
  }

  return 0;
}

function isDateBefore(
  date: string,
  minimumDate: string
) {
  return (
    compareDateStrings(
      date,
      minimumDate
    ) < 0
  );
}

function isDateAfter(
  date: string,
  maximumDate: string
) {
  return (
    compareDateStrings(
      date,
      maximumDate
    ) > 0
  );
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

  /* STRING */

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

  /* JAVASCRIPT DATE */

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

  /* FIRESTORE TIMESTAMP */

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

  /* TIMESTAMP-LIKE OBJECT */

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
RESOLVE ASSIGNED SHIFT

Employee assignment is source of truth.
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
GET EMPLOYEE JOINING DATE

Employee document is used as source of truth.
========================================================= */

async function getEmployeeJoiningDate(
  employeeId: string
): Promise<string | null> {
  if (!employeeId) {
    return null;
  }

  try {
    const employeeRef =
      doc(
        db,
        "employees",
        employeeId
      );

    const snapshot =
      await getDoc(
        employeeRef
      );

    if (
      !snapshot.exists()
    ) {
      return null;
    }

    const employee =
      snapshot.data();

    const joiningDate =
      employee?.joiningDate;

    if (
      typeof joiningDate ===
      "string"
    ) {
      const normalized =
        normalizeHolidayDate(
          joiningDate
        );

      return normalized;
    }

    if (
      joiningDate instanceof
      Date
    ) {
      return normalizeHolidayDate(
        joiningDate
      );
    }

    if (
      joiningDate &&
      typeof joiningDate.toDate ===
        "function"
    ) {
      return normalizeHolidayDate(
        joiningDate
      );
    }

    return null;
  } catch (error) {
    console.error(
      "Failed to load employee joining date:",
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
LOAD HOLIDAYS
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
NEW ABSENCE RULE HELPERS
========================================================= */

/**
 * Returns true when the given date has a normal attendance
 * record containing at least one punch.
 */
function hasPunchOnDate(
  date: string,
  attendance: AttendanceRecord[]
) {
  return attendance.some(
    (record) =>
      record.date === date &&
      (
        record.type ===
          "punch-in" ||
        record.type ===
          "punch-out"
      )
  );
}

/**
 * Returns true when the date is a normal Absent day.
 *
 * IMPORTANT:
 *
 * Weekly Off / Holiday are NOT considered absent here.
 *
 * Only a real day with no attendance record is considered
 * absent.
 */
function isNormalAbsentDate(
  date: string,
  attendance: AttendanceRecord[],
  joiningDate: string,
  today: string
) {
  if (
    isDateBefore(
      date,
      joiningDate
    )
  ) {
    return false;
  }

  if (
    isDateAfter(
      date,
      today
    )
  ) {
    return false;
  }

  return !hasPunchOnDate(
    date,
    attendance
  );
}

/**
 * Count consecutive Absent days immediately BEFORE
 * a Weekly Off / Holiday.
 *
 * Example:
 *
 * Day 1 Absent
 * Day 2 Absent
 * Day 3 Absent
 * Day 4 Absent
 * Day 5 Absent
 * Day 6 Weekly Off
 *
 * => 5 before => Weekly Off becomes Absent.
 */
function countConsecutiveAbsentBefore(
  date: string,
  attendance: AttendanceRecord[],
  joiningDate: string,
  today: string
) {
  let count = 0;

  let checkDate =
    addDaysToDateString(
      date,
      -1
    );

  while (true) {
    if (
      isDateBefore(
        checkDate,
        joiningDate
      )
    ) {
      break;
    }

    if (
      isDateAfter(
        checkDate,
        today
      )
    ) {
      break;
    }

    if (
      !isNormalAbsentDate(
        checkDate,
        attendance,
        joiningDate,
        today
      )
    ) {
      break;
    }

    count++;

    checkDate =
      addDaysToDateString(
        checkDate,
        -1
      );
  }

  return count;
}

/**
 * Count consecutive Absent days immediately AFTER
 * a Weekly Off / Holiday.
 *
 * Example:
 *
 * Day 1 Weekly Off
 * Day 2 Absent
 * Day 3 Absent
 * Day 4 Absent
 * Day 5 Absent
 * Day 6 Absent
 *
 * => 5 after => Weekly Off becomes Absent.
 */
function countConsecutiveAbsentAfter(
  date: string,
  attendance: AttendanceRecord[],
  joiningDate: string,
  today: string
) {
  let count = 0;

  let checkDate =
    addDaysToDateString(
      date,
      1
    );

  while (true) {
    if (
      isDateBefore(
        checkDate,
        joiningDate
      )
    ) {
      break;
    }

    if (
      isDateAfter(
        checkDate,
        today
      )
    ) {
      break;
    }

    if (
      !isNormalAbsentDate(
        checkDate,
        attendance,
        joiningDate,
        today
      )
    ) {
      break;
    }

    count++;

    checkDate =
      addDaysToDateString(
        checkDate,
        1
      );
  }

  return count;
}

/**
 * Special 8-day continuous absence rule.
 *
 * This specifically handles:
 *
 * 4 Absent
 * 1 Weekly Off / Holiday
 * 4 Absent
 *
 * Total surrounding absent days = 8
 *
 * Therefore the Weekly Off / Holiday becomes Absent.
 *
 * It also supports cases where the off/holiday is at one
 * end of an 8-day absence chain because the 5-before / 5-after
 * rule is checked separately.
 */
function hasEightDayContinuousAbsenceAround(
  date: string,
  attendance: AttendanceRecord[],
  joiningDate: string,
  today: string
) {
  const before =
    countConsecutiveAbsentBefore(
      date,
      attendance,
      joiningDate,
      today
    );

  const after =
    countConsecutiveAbsentAfter(
      date,
      attendance,
      joiningDate,
      today
    );

  return (
    before >= 4 &&
    after >= 4
  );
}

/**
 * Final decision for Weekly Off / Holiday.
 *
 * Rule 1:
 * 5 consecutive absent immediately BEFORE
 *
 * OR
 *
 * Rule 2:
 * 5 consecutive absent immediately AFTER
 *
 * OR
 *
 * Rule 3:
 * 4 absent before + 4 absent after
 *
 * In any of these cases:
 *
 * Weekly Off / Holiday => Absent
 */
function shouldCountOffOrHolidayAsAbsent(
  date: string,
  attendance: AttendanceRecord[],
  joiningDate: string,
  today: string
) {
  const absentBefore =
    countConsecutiveAbsentBefore(
      date,
      attendance,
      joiningDate,
      today
    );

  const absentAfter =
    countConsecutiveAbsentAfter(
      date,
      attendance,
      joiningDate,
      today
    );

  /*
   * Rule 1:
   * Minimum 5 continuous absent before.
   */
  if (
    absentBefore >= 5
  ) {
    return true;
  }

  /*
   * Rule 2:
   * Minimum 5 continuous absent after.
   */
  if (
    absentAfter >= 5
  ) {
    return true;
  }

  /*
   * Rule 3:
   * 4 absent before + 4 absent after.
   *
   * This gives the 8 absent-day cycle around the
   * Weekly Off / Holiday.
   */
  if (
    hasEightDayContinuousAbsenceAround(
      date,
      attendance,
      joiningDate,
      today
    )
  ) {
    return true;
  }

  return false;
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
  if (!employeeId) {
    throw new Error(
      "Employee ID is required."
    );
  }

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

  Attendance can NEVER go beyond today.
  ======================================================= */

  const today =
    getTodayDateString();

  /* =======================================================
  EMPLOYEE JOINING DATE

  Attendance can NEVER appear before joining date.
  ======================================================= */

  const joiningDate =
    await getEmployeeJoiningDate(
      employeeId
    );

  if (!joiningDate) {
    throw new Error(
      "Employee joining date not found."
    );
  }

  /* =======================================================
  ACTUAL DISPLAY RANGE

  Start:
  MAX(month start, joining date)

  End:
  MIN(month end, today)
  ======================================================= */

  let displayStartDate =
    monthStartDate;

  let displayEndDate =
    monthEndDate;

  if (
    isDateBefore(
      displayStartDate,
      joiningDate
    )
  ) {
    displayStartDate =
      joiningDate;
  }

  if (
    isDateAfter(
      displayEndDate,
      today
    )
  ) {
    displayEndDate =
      today;
  }

  /* =======================================================
  SELECTED MONTH BEFORE JOINING
  ======================================================= */

  if (
    isDateAfter(
      joiningDate,
      monthEndDate
    )
  ) {
    return {
      records: [],

      summary: {
        present: 0,
        absent: 0,
        weeklyOff: 0,
        holiday: 0,

        totalWorkingMinutes: 0,

        totalLateMinutes: 0,
        totalEarlyMinutes: 0,
      },

      totalDays: 0,

      month,

      year,

      formattedTotalWorkingHours:
        formatMinutes(0),
    };
  }

  /* =======================================================
  FUTURE MONTH
  ======================================================= */

  if (
    isDateAfter(
      monthStartDate,
      today
    )
  ) {
    return {
      records: [],

      summary: {
        present: 0,
        absent: 0,
        weeklyOff: 0,
        holiday: 0,

        totalWorkingMinutes: 0,

        totalLateMinutes: 0,
        totalEarlyMinutes: 0,
      },

      totalDays: 0,

      month,

      year,

      formattedTotalWorkingHours:
        formatMinutes(0),
    };
  }

  /* =======================================================
  EMPLOYEE ASSIGNMENT
  ======================================================= */

  const assignment =
    await getEmployeeAssignment(
      employeeId
    );

  if (!assignment) {
    throw new Error(
      "Employee assignment not found."
    );
  }

  const companyId =
    (assignment as any)
      ?.companyId;

  if (!companyId) {
    throw new Error(
      "Employee company information not found."
    );
  }

  /* =======================================================
  ASSIGNED SHIFT
  ======================================================= */

  const effectiveShift =
    await resolveEmployeeShift(
      assignment,
      shift
    );

  /* =======================================================
  OVERNIGHT
  ======================================================= */

  const overnight =
    isOvernightShift(
      effectiveShift
    );

  /* =======================================================
  ATTENDANCE QUERY RANGE

  We intentionally load extra days around the visible
  month because the 5-before / 5-after and 4+4 rules
  need surrounding attendance data.

  This is important.

  Without this extra range, an off/holiday at the beginning
  or end of the month could not correctly detect continuous
  absence outside the visible month.
  ======================================================= */

  const queryStartDate =
    addDaysToDateString(
      displayStartDate,
      -5
    );

  const queryEndDate =
    addDaysToDateString(
      displayEndDate,
      5
    );

  const attendance =
    await loadAttendanceRecords(
      employeeId,
      queryStartDate,
      queryEndDate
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
        companyId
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
      companyId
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

  /* =======================================================
  LOOP
  ======================================================= */

  let currentDate =
    displayStartDate;

  while (
    !isDateAfter(
      currentDate,
      displayEndDate
    )
  ) {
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
    EXTRA SAFETY
    ===================================================== */

    if (
      isDateBefore(
        date,
        joiningDate
      ) ||
      isDateAfter(
        date,
        today
      )
    ) {
      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    WORK DATE RECORDS
    ===================================================== */

    const dayRecords =
      getRecordsForWorkDate(
        date,
        attendance,
        effectiveShift
      );

    /*
     * IMPORTANT:
     *
     * A punch on Weekly Off / Holiday means the employee
     * worked that day.
     *
     * Therefore we detect punch FIRST before applying
     * Weekly Off / Holiday absence rules.
     */

    const hasPunch =
      dayRecords.some(
        (record) =>
          record.type ===
            "punch-in" ||
          record.type ===
            "punch-out"
      );

    /* =====================================================
    HOLIDAY DETECTION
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

    const isHoliday =
      Boolean(
        holidayRecord
      );

    /* =====================================================
    WEEKLY OFF DETECTION
    ===================================================== */

    const dayOfWeek =
      dateObject.getDay();

    const isWeeklyOff =
      weeklyOffDays.includes(
        dayOfWeek
      );

    /* =====================================================
    HOLIDAY / WEEKLY OFF + PUNCH

    If employee worked:
    
    Holiday + Present
    Weekly Off + Present

    We keep:
    status = Present
    dayType = Holiday / Weekly Off
    ===================================================== */

    if (
      (isHoliday ||
        isWeeklyOff) &&
      hasPunch
    ) {
      const firstPunchIn =
        getFirstPunchIn(
          dayRecords
        );

      const lastPunchOut =
        getLastPunchOut(
          dayRecords
        );

      const workingMinutes =
        calculateWorkingMinutes(
          dayRecords
        );

      const lateMinutes =
        calculateLateMinutes(
          date,
          firstPunchIn,
          effectiveShift
        );

      const earlyMinutes =
        calculateEarlyMinutes(
          date,
          lastPunchOut,
          effectiveShift
        );

      present++;

      totalWorkingMinutes +=
        workingMinutes;

      totalLateMinutes +=
        lateMinutes;

      totalEarlyMinutes +=
        earlyMinutes;

      records.push({
        date,

        day: dayName,

        status:
          "Present",

        dayType:
          isHoliday
            ? "Holiday"
            : "Weekly Off",

        firstPunchIn,

        lastPunchOut,

        workingMinutes,

        lateMinutes,

        earlyMinutes,

        punchRecords:
          dayRecords,
      });

      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    HOLIDAY WITHOUT PUNCH

    First check the special continuous absence rule.

    If rule matches:
    Holiday => Absent

    Otherwise:
    Holiday remains Holiday.
    ===================================================== */

    if (
      isHoliday &&
      !hasPunch
    ) {
      const shouldBeAbsent =
        shouldCountOffOrHolidayAsAbsent(
          date,
          attendance,
          joiningDate,
          today
        );

      if (
        shouldBeAbsent
      ) {
        absent++;

        records.push({
          date,

          day: dayName,

          status:
            "Absent",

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

          punchRecords:
            [],
        });
      } else {
        holiday++;

        records.push({
          date,

          day: dayName,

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

          punchRecords:
            [],
        });
      }

      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    WEEKLY OFF WITHOUT PUNCH

    First check the special continuous absence rule.

    If rule matches:
    Weekly Off => Absent

    Otherwise:
    Weekly Off remains Weekly Off.
    ===================================================== */

    if (
      isWeeklyOff &&
      !hasPunch
    ) {
      const shouldBeAbsent =
        shouldCountOffOrHolidayAsAbsent(
          date,
          attendance,
          joiningDate,
          today
        );

      if (
        shouldBeAbsent
      ) {
        absent++;

        records.push({
          date,

          day: dayName,

          status:
            "Absent",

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

          punchRecords:
            [],
        });
      } else {
        weeklyOff++;

        records.push({
          date,

          day: dayName,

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

          punchRecords:
            [],
        });
      }

      currentDate =
        addDaysToDateString(
          currentDate,
          1
        );

      continue;
    }

    /* =====================================================
    NORMAL ABSENT

    No punch + not Holiday + not Weekly Off.
    ===================================================== */

    if (
      dayRecords.length ===
        0
    ) {
      absent++;

      records.push({
        date,

        day: dayName,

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
    PRESENT
    ===================================================== */

    present++;

    totalWorkingMinutes +=
      workingMinutes;

    totalLateMinutes +=
      lateMinutes;

    totalEarlyMinutes +=
      earlyMinutes;

    /* =====================================================
    NORMAL PRESENT RECORD
    ===================================================== */

    records.push({
      date,

      day: dayName,

      status:
        "Present",

      dayType:
        null,

      firstPunchIn,

      lastPunchOut,

      workingMinutes,

      lateMinutes,

      earlyMinutes,

      punchRecords:
        dayRecords,
    });

    /* =====================================================
    NEXT DAY
    ===================================================== */

    currentDate =
      addDaysToDateString(
        currentDate,
        1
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
    };

  /* =======================================================
  RETURN
  ======================================================= */

  return {
    records,

    summary,

    totalDays:
      records.length,

    month,

    year,

    formattedTotalWorkingHours:
      formatMinutes(
        totalWorkingMinutes
      ),
  };
}