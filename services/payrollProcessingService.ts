import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  Timestamp,
  addDoc,
  updateDoc,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  getMonthlyAttendance,
} from "@/services/employeeAttendanceHistoryService";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

/* =========================================================
   TYPES
========================================================= */

export type PayrollProcessingStatus =
  | "Draft"
  | "Processed"
  | "Paid";

export type PayrollEmployeeResult = {
  employeeId: string;
  employeeDocId: string;
  employeeName: string;

  month: number;
  year: number;

  monthlySalary: number;

  basicSalary: number;
  hra: number;
  da: number;
  conveyanceAllowance: number;
  otherAllowance: number;

  grossSalary: number;

  totalDays: number;
  workingDays: number;

  presentDays: number;
  absentDays: number;
  weeklyOffDays: number;
  holidayDays: number;
  leaveDays: number;

  paidDays: number;
  lopDays: number;

  perDaySalary: number;
  lopDeduction: number;

  overtimeMinutes: number;
  overtimeHours: number;
  overtimeAmount: number;

  grossPayable: number;

  status: PayrollProcessingStatus;
};

/* =========================================================
   HELPERS
========================================================= */

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function roundHours(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/* =========================================================
   DAYS IN MONTH
========================================================= */

function getDaysInMonth(
  year: number,
  month: number
): number {
  return new Date(year, month, 0).getDate();
}

/* =========================================================
   DATE HELPERS
========================================================= */

function formatDateKey(
  year: number,
  month: number,
  day: number
): string {
  return `${year}-${String(month).padStart(
    2,
    "0"
  )}-${String(day).padStart(2, "0")}`;
}

function getTodayDateKey(): string {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

/* =========================================================
   GET EFFECTIVE END DAY
========================================================= */

function getEffectiveMonthEndDay(
  year: number,
  month: number
): number {
  const totalDays = getDaysInMonth(year, month);

  const today = new Date();

  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;

  if (year > currentYear) {
    return 0;
  }

  if (
    year === currentYear &&
    month > currentMonth
  ) {
    return 0;
  }

  if (
    year === currentYear &&
    month === currentMonth
  ) {
    return Math.min(totalDays, today.getDate());
  }

  return totalDays;
}

/* =========================================================
   SALARY STRUCTURE
========================================================= */

async function getEmployeeSalaryStructure(
  employeeDocId: string,
  employeeBusinessId?: string,
  companyId?: string,
  year?: number
): Promise<any | null> {
  if (!employeeDocId) {
    return null;
  }

  console.log("========================================");
  console.log("PAYROLL SALARY LOOKUP");
  console.log("employeeDocId:", employeeDocId);
  console.log("employeeBusinessId:", employeeBusinessId);
  console.log("companyId:", companyId);
  console.log("year:", year);
  console.log("========================================");

  /* 1. EMPLOYEE DOCUMENT */

  try {
    const employeeRef = doc(
      db,
      "employees",
      employeeDocId
    );

    const employeeSnap = await getDoc(employeeRef);

    if (employeeSnap.exists()) {
      const employeeData = employeeSnap.data();

      if (employeeData?.salaryStructure) {
        return {
          ...employeeData.salaryStructure,
        };
      }
    }
  } catch (error) {
    console.error(
      "EMPLOYEE SALARY DOCUMENT LOOKUP ERROR:",
      error
    );
  }

  /* 2. SEARCH BY EMPLOYEE DOCUMENT ID */

  try {
    const salaryQuery = query(
      collection(db, "salaryStructures"),
      where("employeeId", "==", employeeDocId)
    );

    const salarySnap = await getDocs(salaryQuery);

    if (!salarySnap.empty) {
      const matchingDocs = salarySnap.docs;

      let selectedDoc = matchingDocs[0];

      if (companyId) {
        const companyMatch = matchingDocs.find(
          (item) =>
            item.data()?.companyId === companyId
        );

        if (companyMatch) {
          selectedDoc = companyMatch;
        }
      }

      if (year) {
        const yearMatch = matchingDocs.find(
          (item) => item.data()?.year === year
        );

        if (yearMatch) {
          selectedDoc = yearMatch;
        }
      }

      return {
        id: selectedDoc.id,
        ...selectedDoc.data(),
      };
    }
  } catch (error) {
    console.error(
      "SALARY SEARCH BY DOC ID ERROR:",
      error
    );
  }

  /* 3. SEARCH BY EMPLOYEE BUSINESS ID */

  if (
    employeeBusinessId &&
    employeeBusinessId !== employeeDocId
  ) {
    try {
      const salaryQuery = query(
        collection(db, "salaryStructures"),
        where("employeeId", "==", employeeBusinessId)
      );

      const salarySnap = await getDocs(salaryQuery);

      if (!salarySnap.empty) {
        const matchingDocs = salarySnap.docs;

        let selectedDoc = matchingDocs[0];

        if (companyId) {
          const companyMatch = matchingDocs.find(
            (item) =>
              item.data()?.companyId === companyId
          );

          if (companyMatch) {
            selectedDoc = companyMatch;
          }
        }

        if (year) {
          const yearMatch = matchingDocs.find(
            (item) => item.data()?.year === year
          );

          if (yearMatch) {
            selectedDoc = yearMatch;
          }
        }

        return {
          id: selectedDoc.id,
          ...selectedDoc.data(),
        };
      }
    } catch (error) {
      console.error(
        "SALARY SEARCH BY BUSINESS ID ERROR:",
        error
      );
    }
  }

  /* 4. FINAL FALLBACK */

  try {
    const salarySnapshot = await getDocs(
      collection(db, "salaryStructures")
    );

    for (const salaryDoc of salarySnapshot.docs) {
      const salaryData = salaryDoc.data();

      const storedEmployeeId = String(
        salaryData?.employeeId || ""
      );

      const storedEmployeeDocId = String(
        salaryData?.employeeDocId || ""
      );

      const storedEmployeeBusinessId = String(
        salaryData?.employeeBusinessId || ""
      );

      const matchesEmployee =
        storedEmployeeId === String(employeeDocId) ||
        storedEmployeeId === String(employeeBusinessId || "") ||
        storedEmployeeDocId === String(employeeDocId) ||
        storedEmployeeBusinessId === String(employeeBusinessId || "");

      if (!matchesEmployee) {
        continue;
      }

      if (
        companyId &&
        salaryData?.companyId &&
        salaryData.companyId !== companyId
      ) {
        continue;
      }

      return {
        id: salaryDoc.id,
        ...salaryData,
      };
    }
  } catch (error) {
    console.error(
      "FINAL SALARY LOOKUP ERROR:",
      error
    );
  }

  console.error("SALARY STRUCTURE NOT FOUND", {
    employeeDocId,
    employeeBusinessId,
    companyId,
    year,
  });

  return null;
}

/* =========================================================
   GET COMPANY EMPLOYEES
========================================================= */

export async function getCompanyEmployeesForPayroll(
  companyId: string
): Promise<any[]> {
  if (!companyId) {
    return [];
  }

  const employeeQuery = query(
    collection(db, "employees"),
    where("companyId", "==", companyId),
    where("status", "==", "Active")
  );

  const snapshot = await getDocs(employeeQuery);

  return snapshot.docs.map((employeeDoc) => ({
    id: employeeDoc.id,
    ...employeeDoc.data(),
  }));
}

/* =========================================================
   NORMALIZE ATTENDANCE
========================================================= */

function normalizeAttendanceRecords(
  result: any
): any[] {
  if (Array.isArray(result?.records)) {
    return result.records;
  }

  if (Array.isArray(result?.attendance)) {
    return result.attendance;
  }

  if (Array.isArray(result?.data)) {
    return result.data;
  }

  if (Array.isArray(result)) {
    return result;
  }

  return [];
}

/* =========================================================
   GET RECORD DATE
========================================================= */

function getAttendanceDate(
  record: any
): string | null {
  const possibleValues = [
    record?.date,
    record?.attendanceDate,
    record?.dayDate,
    record?.dateKey,
  ];

  for (const value of possibleValues) {
    if (typeof value === "string") {
      const match = value.match(/^\d{4}-\d{2}-\d{2}/);

      if (match) {
        return match[0];
      }
    }

    if (value instanceof Timestamp) {
      return value.toDate().toISOString().substring(0, 10);
    }

    if (value instanceof Date) {
      return value.toISOString().substring(0, 10);
    }
  }

  return null;
}

/* =========================================================
   STATUS HELPERS
========================================================= */

function normalizeStatus(status: any): string {
  return String(status || "").trim().toLowerCase();
}

function isPresentStatus(status: string): boolean {
  const normalized = normalizeStatus(status);

  return (
    normalized === "present" ||
    normalized.includes("present • weekly off") ||
    normalized.includes("present - weekly off") ||
    normalized.includes("present on weekly off") ||
    normalized.includes("present • holiday") ||
    normalized.includes("present - holiday") ||
    normalized.includes("present on holiday")
  );
}

function isAbsentStatus(status: string): boolean {
  return normalizeStatus(status) === "absent";
}

function isWeeklyOffStatus(status: string): boolean {
  const normalized = normalizeStatus(status);

  return (
    normalized === "weekly off" ||
    normalized === "week off" ||
    normalized === "weeklyoff"
  );
}

function isHolidayStatus(status: string): boolean {
  const normalized = normalizeStatus(status);

  return (
    normalized === "holiday" ||
    normalized === "public holiday"
  );
}

function isLeaveStatus(status: string): boolean {
  const normalized = normalizeStatus(status);

  return (
    normalized.includes("leave") ||
    normalized === "approved leave"
  );
}

/* =========================================================
   WEEKLY OFF / HOLIDAY ABSENCE RULE
========================================================= */

function hasAbsentWithinFiveDays(
  dateKey: string,
  absentDateKeys: Set<string>
): boolean {
  const base = new Date(`${dateKey}T00:00:00`);

  for (let offset = 1; offset <= 5; offset++) {
    const before = new Date(base);
    before.setDate(base.getDate() - offset);

    const after = new Date(base);
    after.setDate(base.getDate() + offset);

    const beforeKey = formatDateKey(
      before.getFullYear(),
      before.getMonth() + 1,
      before.getDate()
    );

    const afterKey = formatDateKey(
      after.getFullYear(),
      after.getMonth() + 1,
      after.getDate()
    );

    if (
      absentDateKeys.has(beforeKey) ||
      absentDateKeys.has(afterKey)
    ) {
      return true;
    }
  }

  return false;
}

function applyWeeklyOffHolidayAbsenceRule(
  attendance: any[],
  effectiveStartDay: number,
  effectiveEndDay: number,
  year: number,
  month: number
) {
  const absentDateKeys = new Set<string>();
  const offHolidayDateKeys = new Set<string>();
  const workedOffHolidayDateKeys = new Set<string>();

  for (const record of attendance) {
    const recordDate = getAttendanceDate(record);

    if (!recordDate) continue;

    if (
      !recordDate.startsWith(
        `${year}-${String(month).padStart(2, "0")}-`
      )
    ) {
      continue;
    }

    const day = Number(recordDate.substring(8, 10));

    if (
      day < effectiveStartDay ||
      day > effectiveEndDay
    ) {
      continue;
    }

    const status = String(record?.status || "");

    if (isAbsentStatus(status)) {
      absentDateKeys.add(recordDate);
      continue;
    }

    if (isPresentStatus(status)) {
      const normalized = normalizeStatus(status);

      if (
        normalized.includes("weekly off") ||
        normalized.includes("week off") ||
        normalized.includes("holiday")
      ) {
        workedOffHolidayDateKeys.add(recordDate);
      }

      continue;
    }

    if (
      isWeeklyOffStatus(status) ||
      isHolidayStatus(status)
    ) {
      offHolidayDateKeys.add(recordDate);
    }
  }

  let additionalWeeklyOffLopDays = 0;
  let additionalHolidayLopDays = 0;

  for (const dateKey of offHolidayDateKeys) {
    if (workedOffHolidayDateKeys.has(dateKey)) {
      continue;
    }

    if (hasAbsentWithinFiveDays(dateKey, absentDateKeys)) {
      const record = attendance.find(
        (item: any) =>
          getAttendanceDate(item) === dateKey
      );

      if (isHolidayStatus(String(record?.status || ""))) {
        additionalHolidayLopDays++;
      } else {
        additionalWeeklyOffLopDays++;
      }
    }
  }

  return {
    weeklyOffLopDays: additionalWeeklyOffLopDays,
    holidayLopDays: additionalHolidayLopDays,
    total:
      additionalWeeklyOffLopDays +
      additionalHolidayLopDays,
  };
}

/* =========================================================
   JOINING DATE
========================================================= */

function getJoiningDate(
  employee: any
): string | null {
  const values = [
    employee?.joiningDate,
    employee?.dateOfJoining,
    employee?.doj,
    employee?.employmentStartDate,
  ];

  for (const value of values) {
    if (
      typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}/.test(value)
    ) {
      return value.substring(0, 10);
    }

    if (value instanceof Timestamp) {
      return value.toDate().toISOString().substring(0, 10);
    }

    if (value instanceof Date) {
      return value.toISOString().substring(0, 10);
    }
  }

  return null;
}

/* =========================================================
   EFFECTIVE START DAY
========================================================= */

function getEffectiveStartDay(
  employee: any,
  year: number,
  month: number
): number {
  const joiningDate = getJoiningDate(employee);

  if (!joiningDate) {
    return 1;
  }

  const joining = new Date(`${joiningDate}T00:00:00`);

  const joiningYear = joining.getFullYear();
  const joiningMonth = joining.getMonth() + 1;
  const joiningDay = joining.getDate();

  if (joiningYear > year) {
    return 0;
  }

  if (
    joiningYear === year &&
    joiningMonth > month
  ) {
    return 0;
  }

  if (
    joiningYear === year &&
    joiningMonth === month
  ) {
    return joiningDay;
  }

  return 1;
}

/* =========================================================
   EFFECTIVE DAYS
========================================================= */

function getEffectiveDays(
  employee: any,
  year: number,
  month: number
): number {
  const startDay = getEffectiveStartDay(
    employee,
    year,
    month
  );

  const endDay = getEffectiveMonthEndDay(
    year,
    month
  );

  if (
    startDay <= 0 ||
    endDay <= 0 ||
    startDay > endDay
  ) {
    return 0;
  }

  return endDay - startDay + 1;
}

/* =========================================================
   SALARY COMPONENTS
========================================================= */

function getSalaryComponents(salary: any) {
  const monthlySalary = Number(
    salary?.monthlySalary ??
      salary?.grossSalary ??
      salary?.totalSalary ??
      salary?.salary ??
      0
  );

  const basicSalary = Number(
    salary?.basicSalary ??
      salary?.basic ??
      0
  );

  const hra = Number(
    salary?.hra ??
      salary?.hraAllowance ??
      0
  );

  const da = Number(
    salary?.da ??
      salary?.dearnessAllowance ??
      0
  );

  const conveyanceAllowance = Number(
    salary?.conveyanceAllowance ??
      salary?.conveyance ??
      0
  );

  const otherAllowance = Number(
    salary?.otherAllowance ??
      salary?.otherAllowances ??
      0
  );

  const calculatedGross =
    basicSalary +
    hra +
    da +
    conveyanceAllowance +
    otherAllowance;

  const grossSalary =
    monthlySalary > 0
      ? monthlySalary
      : calculatedGross;

  return {
    monthlySalary: roundMoney(grossSalary),
    basicSalary: roundMoney(basicSalary),
    hra: roundMoney(hra),
    da: roundMoney(da),
    conveyanceAllowance: roundMoney(conveyanceAllowance),
    otherAllowance: roundMoney(otherAllowance),
    grossSalary: roundMoney(grossSalary),
  };
}

/* =========================================================
   OVERTIME CALCULATION
========================================================= */

/*
 * OT payment rule:
 *
 * Monthly Salary / 30 = Daily Salary
 * Daily Salary / 6 = Hourly OT Rate
 *
 * OT Amount =
 * Eligible OT Hours * Hourly OT Rate
 *
 * IMPORTANT:
 * Eligible OT minutes are already calculated
 * by employeeAttendanceHistoryService.
 *
 * This function only calculates payment.
 */

function calculateOvertimePayment(
  monthlySalary: number,
  overtimeMinutes: number
): {
  overtimeHours: number;
  overtimeAmount: number;
} {
  const safeSalary = Math.max(
    0,
    Number(monthlySalary) || 0
  );

  const safeMinutes = Math.max(
    0,
    Number(overtimeMinutes) || 0
  );

  const overtimeHours = safeMinutes / 60;

  const dailySalary = safeSalary / 30;

  const hourlyOvertimeRate = dailySalary / 6;

  const overtimeAmount =
    overtimeHours * hourlyOvertimeRate;

  return {
    overtimeHours: roundHours(overtimeHours),
    overtimeAmount: roundMoney(overtimeAmount),
  };
}

/* =========================================================
   GET UNIQUE ELIGIBLE OVERTIME MINUTES
========================================================= */

function getEligibleOvertimeMinutes(
  attendance: any[],
  effectiveStartDay: number,
  effectiveEndDay: number,
  year: number,
  month: number
): number {
  const processedDates = new Set<string>();

  let totalOvertimeMinutes = 0;

  for (const record of attendance) {
    const recordDate = getAttendanceDate(record);

    if (!recordDate) {
      continue;
    }

    if (
      !recordDate.startsWith(
        `${year}-${String(month).padStart(2, "0")}-`
      )
    ) {
      continue;
    }

    const day = Number(recordDate.substring(8, 10));

    if (
      day < effectiveStartDay ||
      day > effectiveEndDay
    ) {
      continue;
    }

    if (processedDates.has(recordDate)) {
      continue;
    }

    processedDates.add(recordDate);

    if (
      !isPresentStatus(
        String(record?.status || "")
      )
    ) {
      continue;
    }

    const minutes = Math.max(
      0,
      Number(record?.overtimeMinutes || 0)
    );

    totalOvertimeMinutes += minutes;
  }

  return totalOvertimeMinutes;
}

/* =========================================================
   PROCESS ONE EMPLOYEE
========================================================= */

export async function processEmployeePayroll(
  employee: any,
  year: number,
  month: number
): Promise<PayrollEmployeeResult> {
  if (!employee?.id) {
    throw new Error("Employee ID is required.");
  }

  if (!employee?.companyId) {
    throw new Error("Employee company ID is missing.");
  }

  /* SALARY */

  const salary = await getEmployeeSalaryStructure(
    employee.id,
    employee.employeeId,
    employee.companyId,
    year
  );

  if (!salary) {
    throw new Error(
      `Salary structure not found for ${
        employee.fullName ||
        `${employee.firstName || ""} ${employee.lastName || ""}`.trim() ||
        employee.employeeId ||
        employee.id
      }. Please save the employee salary structure first.`
    );
  }

  const salaryComponents = getSalaryComponents(salary);

  if (salaryComponents.grossSalary <= 0) {
    throw new Error(
      `Invalid salary structure for ${
        employee.fullName ||
        employee.employeeId ||
        employee.id
      }.`
    );
  }

  /* ASSIGNMENT */

  const assignment = await getEmployeeAssignment(
    employee.id
  );

  if (!assignment?.companyId) {
    throw new Error(
      `Assignment not found for ${
        employee.fullName ||
        employee.employeeId ||
        employee.id
      }.`
    );
  }

  if (
    String(assignment.companyId) !==
    String(employee.companyId)
  ) {
    throw new Error(
      `Employee assignment company mismatch for ${
        employee.fullName ||
        employee.employeeId ||
        employee.id
      }.`
    );
  }

  /* ATTENDANCE */

  const attendanceResult = await getMonthlyAttendance(
    employee.id,
    year,
    month
  );

  const attendance = normalizeAttendanceRecords(
    attendanceResult
  );

  /* EFFECTIVE DAYS */

  const effectiveStartDay = getEffectiveStartDay(
    employee,
    year,
    month
  );

  const effectiveEndDay = getEffectiveMonthEndDay(
    year,
    month
  );

  const effectiveDays = getEffectiveDays(
    employee,
    year,
    month
  );

  /* NO EFFECTIVE DAYS */

  if (effectiveDays <= 0) {
    return {
      employeeId:
        employee.employeeId || employee.id,

      employeeDocId: employee.id,

      employeeName:
        employee.fullName ||
        `${employee.firstName || ""} ${
          employee.lastName || ""
        }`.trim(),

      month,
      year,

      ...salaryComponents,

      totalDays: 0,
      workingDays: 0,

      presentDays: 0,
      absentDays: 0,
      weeklyOffDays: 0,
      holidayDays: 0,
      leaveDays: 0,

      paidDays: 0,
      lopDays: 0,

      perDaySalary: 0,
      lopDeduction: 0,

      overtimeMinutes: 0,
      overtimeHours: 0,
      overtimeAmount: 0,

      grossPayable: 0,

      status: "Processed",
    };
  }

  /* COUNTERS */

  let presentDays = 0;
  let absentDays = 0;
  let weeklyOffDays = 0;
  let holidayDays = 0;
  let leaveDays = 0;

  const processedDates = new Set<string>();

  /* PROCESS ATTENDANCE */

  for (const record of attendance) {
    const recordDate = getAttendanceDate(record);

    if (!recordDate) {
      continue;
    }

    if (
      !recordDate.startsWith(
        `${year}-${String(month).padStart(2, "0")}-`
      )
    ) {
      continue;
    }

    if (processedDates.has(recordDate)) {
      continue;
    }

    const day = Number(recordDate.substring(8, 10));

    if (day < effectiveStartDay) {
      continue;
    }

    if (day > effectiveEndDay) {
      continue;
    }

    processedDates.add(recordDate);

    const status = String(record?.status || "");

    if (isPresentStatus(status)) {
      presentDays++;
      continue;
    }

    if (isAbsentStatus(status)) {
      absentDays++;
      continue;
    }

    if (isWeeklyOffStatus(status)) {
      weeklyOffDays++;
      continue;
    }

    if (isHolidayStatus(status)) {
      holidayDays++;
      continue;
    }

    if (isLeaveStatus(status)) {
      leaveDays++;
      continue;
    }
  }

  /* PAID DAYS */

  const paidDays =
    presentDays +
    weeklyOffDays +
    holidayDays +
    leaveDays;

  /* LOP DAYS */

  const offHolidayLop =
    applyWeeklyOffHolidayAbsenceRule(
      attendance,
      effectiveStartDay,
      effectiveEndDay,
      year,
      month
    );

  const lopDays =
    absentDays +
    offHolidayLop.total;

  weeklyOffDays = Math.max(
    0,
    weeklyOffDays -
      offHolidayLop.weeklyOffLopDays
  );

  holidayDays = Math.max(
    0,
    holidayDays -
      offHolidayLop.holidayLopDays
  );

  absentDays += offHolidayLop.total;

  /* PER DAY SALARY - EXISTING LOP RULE */

  const perDaySalary =
    effectiveDays > 0
      ? salaryComponents.grossSalary / effectiveDays
      : 0;

  /* LOP DEDUCTION */

  const lopDeduction =
    perDaySalary * lopDays;

  /* OVERTIME MINUTES */

  const overtimeMinutes =
    getEligibleOvertimeMinutes(
      attendance,
      effectiveStartDay,
      effectiveEndDay,
      year,
      month
    );

  /* OVERTIME PAYMENT */

  const overtimePayment =
    calculateOvertimePayment(
      salaryComponents.monthlySalary,
      overtimeMinutes
    );

  /* GROSS PAYABLE */

  const grossPayable = Math.max(
    0,
    salaryComponents.grossSalary -
      lopDeduction
  ) + overtimePayment.overtimeAmount;

  /* WORKING DAYS */

  const workingDays =
    presentDays +
    absentDays;

  /* RESULT */

  return {
    employeeId:
      employee.employeeId || employee.id,

    employeeDocId: employee.id,

    employeeName:
      employee.fullName ||
      `${employee.firstName || ""} ${
        employee.lastName || ""
      }`.trim(),

    month,
    year,

    monthlySalary:
      salaryComponents.monthlySalary,

    basicSalary:
      salaryComponents.basicSalary,

    hra:
      salaryComponents.hra,

    da:
      salaryComponents.da,

    conveyanceAllowance:
      salaryComponents.conveyanceAllowance,

    otherAllowance:
      salaryComponents.otherAllowance,

    grossSalary:
      salaryComponents.grossSalary,

    totalDays:
      effectiveDays,

    workingDays,

    presentDays,

    absentDays,

    weeklyOffDays,

    holidayDays,

    leaveDays,

    paidDays,

    lopDays,

    perDaySalary:
      roundMoney(perDaySalary),

    lopDeduction:
      roundMoney(lopDeduction),

    overtimeMinutes,

    overtimeHours:
      overtimePayment.overtimeHours,

    overtimeAmount:
      overtimePayment.overtimeAmount,

    grossPayable:
      roundMoney(grossPayable),

    status: "Processed",
  };
}

/* =========================================================
   PROCESS ALL EMPLOYEES
========================================================= */

export async function processCompanyPayroll(
  companyId: string,
  year: number,
  month: number
): Promise<PayrollEmployeeResult[]> {
  if (!companyId) {
    throw new Error("Company ID is required.");
  }

  if (
    year < 2000 ||
    month < 1 ||
    month > 12
  ) {
    throw new Error("Invalid payroll month/year.");
  }

  const employees = await getCompanyEmployeesForPayroll(
    companyId
  );

  const results: PayrollEmployeeResult[] = [];

  for (const employee of employees) {
    try {
      if (
        String(employee?.companyId) !==
        String(companyId)
      ) {
        console.warn(
          "Skipping employee because companyId does not match:",
          employee?.employeeId || employee?.id
        );

        continue;
      }

      const result = await processEmployeePayroll(
        employee,
        year,
        month
      );

      results.push(result);
    } catch (error) {
      console.error(
        `Payroll failed for employee ${
          employee?.employeeId || employee?.id
        }:`,
        error
      );
    }
  }

  return results;
}

/* =========================================================
   SAVE PAYROLL PROCESSING
========================================================= */

export async function savePayrollProcessing(
  companyId: string,
  year: number,
  month: number,
  results: PayrollEmployeeResult[]
) {
  if (!companyId) {
    throw new Error("Company ID is required.");
  }

  if (
    !Array.isArray(results) ||
    results.length === 0
  ) {
    throw new Error("No payroll records to save.");
  }

  const payrollQuery = query(
    collection(db, "payrollProcessing"),
    where("companyId", "==", companyId),
    where("year", "==", year),
    where("month", "==", month)
  );

  const existingSnapshot = await getDocs(payrollQuery);

  if (!existingSnapshot.empty) {
    const existingDoc = existingSnapshot.docs[0];

    await updateDoc(existingDoc.ref, {
      employees: results,
      employeeCount: results.length,
      status: "Processed",
      updatedAt: Timestamp.now(),
    });

    return {
      id: existingDoc.id,
      updated: true,
    };
  }

  const payrollRef = await addDoc(
    collection(db, "payrollProcessing"),
    {
      companyId,
      year,
      month,
      employeeCount: results.length,
      employees: results,
      status: "Processed",
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    }
  );

  return {
    id: payrollRef.id,
    updated: false,
  };
}

/* =========================================================
   GET PAYROLL PROCESSING
========================================================= */

export async function getPayrollProcessing(
  companyId: string,
  year: number,
  month: number
): Promise<any | null> {
  if (!companyId) {
    return null;
  }

  const payrollQuery = query(
    collection(db, "payrollProcessing"),
    where("companyId", "==", companyId),
    where("year", "==", year),
    where("month", "==", month)
  );

  const snapshot = await getDocs(payrollQuery);

  if (snapshot.empty) {
    return null;
  }

  const payrollDoc = snapshot.docs[0];

  return {
    id: payrollDoc.id,
    ...payrollDoc.data(),
  };
}

/* =========================================================
   MARK ONE EMPLOYEE PAYROLL AS PAID
========================================================= */

export async function markPayrollAsPaid(
  companyId: string,
  year: number,
  month: number,
  employeeDocId: string
) {
  if (!companyId) {
    throw new Error("Company ID is required.");
  }

  if (!employeeDocId) {
    throw new Error("Employee ID is required.");
  }

  const payrollQuery = query(
    collection(db, "payrollProcessing"),
    where("companyId", "==", companyId),
    where("year", "==", year),
    where("month", "==", month)
  );

  const snapshot = await getDocs(payrollQuery);

  if (snapshot.empty) {
    throw new Error("Payroll record not found.");
  }

  const payrollDoc = snapshot.docs[0];
  const payrollData = payrollDoc.data();

  const employees = Array.isArray(payrollData.employees)
    ? payrollData.employees
    : [];

  const employeeIndex = employees.findIndex(
    (item: any) =>
      String(item?.employeeDocId || "") ===
      String(employeeDocId)
  );

  if (employeeIndex < 0) {
    throw new Error("Employee payroll record not found.");
  }

  const currentEmployee = employees[employeeIndex];

  if (
    String(currentEmployee?.status || "").toLowerCase() ===
    "paid"
  ) {
    return {
      id: payrollDoc.id,
      alreadyPaid: true,
    };
  }

  employees[employeeIndex] = {
    ...currentEmployee,
    status: "Paid",
    paidAt: Timestamp.now(),
  };

  await updateDoc(payrollDoc.ref, {
    employees,
    updatedAt: Timestamp.now(),
  });

  return {
    id: payrollDoc.id,
    alreadyPaid: false,
  };
}

/* =========================================================
   PROCESS + SAVE
========================================================= */

export async function processAndSaveCompanyPayroll(
  companyId: string,
  year: number,
  month: number
) {
  const results = await processCompanyPayroll(
    companyId,
    year,
    month
  );

  if (results.length === 0) {
    throw new Error(
      "No employee payroll could be processed."
    );
  }

  const saved = await savePayrollProcessing(
    companyId,
    year,
    month,
    results
  );

  return {
    ...saved,
    results,
    employeeCount: results.length,
  };
}