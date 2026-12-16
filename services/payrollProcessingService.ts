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

  grossPayable: number;

  status: PayrollProcessingStatus;
};

/* =========================================================
   HELPERS
========================================================= */

function roundMoney(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/* =========================================================
   DAYS IN MONTH
========================================================= */

function getDaysInMonth(
  year: number,
  month: number
): number {
  return new Date(
    year,
    month,
    0
  ).getDate();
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

/*
 * Important:
 *
 * Payroll must NEVER process future dates.
 *
 * Example:
 * Today = 20 Aug
 * August has 31 days
 *
 * Payroll effective dates = 1 Aug -> 20 Aug
 *
 * Future dates 21 -> 31 Aug are ignored.
 *
 * For previous months:
 * Full month is processed.
 */

function getEffectiveMonthEndDay(
  year: number,
  month: number
): number {
  const totalDays =
    getDaysInMonth(
      year,
      month
    );

  const today =
    new Date();

  const currentYear =
    today.getFullYear();

  const currentMonth =
    today.getMonth() + 1;

  if (
    year > currentYear
  ) {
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
    return Math.min(
      totalDays,
      today.getDate()
    );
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

  console.log(
    "========================================"
  );

  console.log(
    "PAYROLL SALARY LOOKUP"
  );

  console.log(
    "employeeDocId:",
    employeeDocId
  );

  console.log(
    "employeeBusinessId:",
    employeeBusinessId
  );

  console.log(
    "companyId:",
    companyId
  );

  console.log(
    "year:",
    year
  );

  console.log(
    "========================================"
  );

  /* =======================================================
     1. FIRST CHECK EMPLOYEE DOCUMENT
  ======================================================= */

  try {
    const employeeRef = doc(
      db,
      "employees",
      employeeDocId
    );

    const employeeSnap =
      await getDoc(employeeRef);

    if (employeeSnap.exists()) {
      const employeeData =
        employeeSnap.data();

      console.log(
        "EMPLOYEE DOCUMENT FOUND:",
        employeeDocId
      );

      if (
        employeeData?.salaryStructure
      ) {
        console.log(
          "✅ SALARY FOUND INSIDE EMPLOYEE DOCUMENT"
        );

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

  /* =======================================================
     2. SEARCH BY EMPLOYEE DOCUMENT ID
  ======================================================= */

  try {
    const salaryQuery =
      query(
        collection(
          db,
          "salaryStructures"
        ),
        where(
          "employeeId",
          "==",
          employeeDocId
        )
      );

    const salarySnap =
      await getDocs(
        salaryQuery
      );

    console.log(
      "SALARY SEARCH BY DOC ID:",
      salarySnap.size
    );

    if (
      !salarySnap.empty
    ) {
      const matchingDocs =
        salarySnap.docs;

      /*
       * Prefer matching company/year
       * when those fields exist.
       */

      let selectedDoc =
        matchingDocs[0];

      if (companyId) {
        const companyMatch =
          matchingDocs.find(
            (item) =>
              item.data()
                ?.companyId ===
              companyId
          );

        if (companyMatch) {
          selectedDoc =
            companyMatch;
        }
      }

      if (year) {
        const yearMatch =
          matchingDocs.find(
            (item) =>
              item.data()
                ?.year ===
              year
          );

        if (yearMatch) {
          selectedDoc =
            yearMatch;
        }
      }

      console.log(
        "✅ SALARY FOUND BY EMPLOYEE DOC ID:",
        selectedDoc.id
      );

      return {
        id:
          selectedDoc.id,

        ...selectedDoc.data(),
      };
    }
  } catch (error) {
    console.error(
      "SALARY SEARCH BY DOC ID ERROR:",
      error
    );
  }

  /* =======================================================
     3. SEARCH BY EMPLOYEE BUSINESS ID
  ======================================================= */

  if (
    employeeBusinessId &&
    employeeBusinessId !==
      employeeDocId
  ) {
    try {
      const salaryQuery =
        query(
          collection(
            db,
            "salaryStructures"
          ),
          where(
            "employeeId",
            "==",
            employeeBusinessId
          )
        );

      const salarySnap =
        await getDocs(
          salaryQuery
        );

      console.log(
        "SALARY SEARCH BY BUSINESS ID:",
        salarySnap.size
      );

      if (
        !salarySnap.empty
      ) {
        const matchingDocs =
          salarySnap.docs;

        let selectedDoc =
          matchingDocs[0];

        /*
         * Prefer company match.
         */

        if (companyId) {
          const companyMatch =
            matchingDocs.find(
              (item) =>
                item.data()
                  ?.companyId ===
                companyId
            );

          if (companyMatch) {
            selectedDoc =
              companyMatch;
          }
        }

        /*
         * Prefer year match.
         */

        if (year) {
          const yearMatch =
            matchingDocs.find(
              (item) =>
                item.data()
                  ?.year ===
                year
            );

          if (yearMatch) {
            selectedDoc =
              yearMatch;
          }
        }

        console.log(
          "✅ SALARY FOUND BY EMPLOYEE BUSINESS ID:",
          selectedDoc.id
        );

        return {
          id:
            selectedDoc.id,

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

  /* =======================================================
     4. FINAL FALLBACK
     
     Search employeeId OR id style fields
     manually from salaryStructures.
  ======================================================= */

  try {
    const salarySnapshot =
      await getDocs(
        collection(
          db,
          "salaryStructures"
        )
      );

    console.log(
      "TOTAL SALARY STRUCTURES:",
      salarySnapshot.size
    );

    for (
      const salaryDoc of
        salarySnapshot.docs
    ) {
      const salaryData =
        salaryDoc.data();

      const storedEmployeeId =
        String(
          salaryData?.employeeId ||
            ""
        );

      const storedEmployeeDocId =
        String(
          salaryData?.employeeDocId ||
            ""
        );

      const storedEmployeeBusinessId =
        String(
          salaryData?.employeeBusinessId ||
            ""
        );

      const matchesEmployee =
        storedEmployeeId ===
          String(
            employeeDocId
          ) ||
        storedEmployeeId ===
          String(
            employeeBusinessId ||
              ""
          ) ||
        storedEmployeeDocId ===
          String(
            employeeDocId
          ) ||
        storedEmployeeBusinessId ===
          String(
            employeeBusinessId ||
              ""
          );

      if (!matchesEmployee) {
        continue;
      }

      /*
       * Company validation if available.
       */

      if (
        companyId &&
        salaryData?.companyId &&
        salaryData.companyId !==
          companyId
      ) {
        continue;
      }

      console.log(
        "✅ SALARY FOUND USING FINAL FALLBACK:",
        salaryDoc.id
      );

      return {
        id:
          salaryDoc.id,

        ...salaryData,
      };
    }
  } catch (error) {
    console.error(
      "FINAL SALARY LOOKUP ERROR:",
      error
    );
  }

  /* =======================================================
     5. NOT FOUND
  ======================================================= */

  console.error(
    "❌ SALARY STRUCTURE NOT FOUND",
    {
      employeeDocId,
      employeeBusinessId,
      companyId,
      year,
    }
  );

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

  const employeeQuery =
    query(
      collection(
        db,
        "employees"
      ),
      where(
        "companyId",
        "==",
        companyId
      ),
      where(
        "status",
        "==",
        "Active"
      )
    );

  const snapshot =
    await getDocs(
      employeeQuery
    );

  return snapshot.docs.map(
    (employeeDoc) => ({
      id:
        employeeDoc.id,

      ...employeeDoc.data(),
    })
  );
}

/* =========================================================
   NORMALIZE ATTENDANCE
========================================================= */

function normalizeAttendanceRecords(
  result: any
): any[] {
  if (
    Array.isArray(
      result?.records
    )
  ) {
    return result.records;
  }

  if (
    Array.isArray(
      result?.attendance
    )
  ) {
    return result.attendance;
  }

  if (
    Array.isArray(
      result?.data
    )
  ) {
    return result.data;
  }

  if (
    Array.isArray(result)
  ) {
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

  for (
    const value of possibleValues
  ) {
    if (
      typeof value === "string"
    ) {
      const match =
        value.match(
          /^\d{4}-\d{2}-\d{2}/
        );

      if (match) {
        return match[0];
      }
    }

    /*
     * Firebase Timestamp
     */
    if (
      value instanceof Timestamp
    ) {
      return value
        .toDate()
        .toISOString()
        .substring(0, 10);
    }

    /*
     * JS Date
     */
    if (
      value instanceof Date
    ) {
      return value
        .toISOString()
        .substring(0, 10);
    }
  }

  return null;
}

/* =========================================================
   STATUS HELPERS
========================================================= */

function normalizeStatus(
  status: any
): string {
  return String(
    status || ""
  )
    .trim()
    .toLowerCase();
}

/* =========================================================
   PRESENT
========================================================= */

function isPresentStatus(
  status: string
): boolean {
  const normalized =
    normalizeStatus(
      status
    );

  /*
   * Normal Present
   */

  if (
    normalized ===
    "present"
  ) {
    return true;
  }

  /*
   * Employee worked on Weekly Off
   */

  if (
    normalized.includes(
      "present • weekly off"
    )
  ) {
    return true;
  }

  if (
    normalized.includes(
      "present - weekly off"
    )
  ) {
    return true;
  }

  if (
    normalized.includes(
      "present on weekly off"
    )
  ) {
    return true;
  }

  /*
   * Employee worked on Holiday
   */

  if (
    normalized.includes(
      "present • holiday"
    )
  ) {
    return true;
  }

  if (
    normalized.includes(
      "present - holiday"
    )
  ) {
    return true;
  }

  if (
    normalized.includes(
      "present on holiday"
    )
  ) {
    return true;
  }

  return false;
}

/* =========================================================
   ABSENT
========================================================= */

function isAbsentStatus(
  status: string
): boolean {
  return (
    normalizeStatus(
      status
    ) === "absent"
  );
}

/* =========================================================
   WEEKLY OFF
========================================================= */

function isWeeklyOffStatus(
  status: string
): boolean {
  const normalized =
    normalizeStatus(
      status
    );

  return (
    normalized ===
      "weekly off" ||
    normalized ===
      "week off" ||
    normalized ===
      "weeklyoff"
  );
}

/* =========================================================
   HOLIDAY
========================================================= */

function isHolidayStatus(
  status: string
): boolean {
  const normalized =
    normalizeStatus(
      status
    );

  return (
    normalized ===
      "holiday" ||
    normalized ===
      "public holiday"
  );
}

/* =========================================================
   LEAVE
========================================================= */

function isLeaveStatus(
  status: string
): boolean {
  const normalized =
    normalizeStatus(
      status
    );

  return (
    normalized.includes(
      "leave"
    ) ||
    normalized ===
      "approved leave"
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

    const beforeKey = `${before.getFullYear()}-${String(
      before.getMonth() + 1
    ).padStart(2, "0")}-${String(before.getDate()).padStart(2, "0")}`;

    const afterKey = `${after.getFullYear()}-${String(
      after.getMonth() + 1
    ).padStart(2, "0")}-${String(after.getDate()).padStart(2, "0")}`;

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
    if (!recordDate.startsWith(`${year}-${String(month).padStart(2, "0")}-`)) continue;

    const day = Number(recordDate.substring(8, 10));
    if (day < effectiveStartDay || day > effectiveEndDay) continue;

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
    if (workedOffHolidayDateKeys.has(dateKey)) continue;

    if (hasAbsentWithinFiveDays(dateKey, absentDateKeys)) {
      const record = attendance.find(
        (item: any) => getAttendanceDate(item) === dateKey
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
    total: additionalWeeklyOffLopDays + additionalHolidayLopDays,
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

  for (
    const value of values
  ) {
    if (
      typeof value === "string" &&
      /^\d{4}-\d{2}-\d{2}/.test(
        value
      )
    ) {
      return value.substring(
        0,
        10
      );
    }

    if (
      value instanceof Timestamp
    ) {
      return value
        .toDate()
        .toISOString()
        .substring(0, 10);
    }

    if (
      value instanceof Date
    ) {
      return value
        .toISOString()
        .substring(0, 10);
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
  const joiningDate =
    getJoiningDate(
      employee
    );

  if (!joiningDate) {
    return 1;
  }

  const joining =
    new Date(
      `${joiningDate}T00:00:00`
    );

  const joiningYear =
    joining.getFullYear();

  const joiningMonth =
    joining.getMonth() + 1;

  const joiningDay =
    joining.getDate();

  /*
   * Employee joined after
   * payroll month.
   */

  if (
    joiningYear > year
  ) {
    return 0;
  }

  if (
    joiningYear === year &&
    joiningMonth > month
  ) {
    return 0;
  }

  /*
   * Joined in current payroll month.
   */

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
  const startDay =
    getEffectiveStartDay(
      employee,
      year,
      month
    );

  const endDay =
    getEffectiveMonthEndDay(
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

  return (
    endDay -
    startDay +
    1
  );
}

/* =========================================================
   SALARY COMPONENTS
========================================================= */

function getSalaryComponents(
  salary: any
) {
  const monthlySalary =
    Number(
      salary?.monthlySalary ??
        salary?.grossSalary ??
        salary?.totalSalary ??
        salary?.salary ??
        0
    );

  const basicSalary =
    Number(
      salary?.basicSalary ??
        salary?.basic ??
        0
    );

  const hra =
    Number(
      salary?.hra ??
        salary?.hraAllowance ??
        0
    );

  const da =
    Number(
      salary?.da ??
        salary?.dearnessAllowance ??
        0
    );

  const conveyanceAllowance =
    Number(
      salary?.conveyanceAllowance ??
        salary?.conveyance ??
        0
    );

  const otherAllowance =
    Number(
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
    monthlySalary:
      roundMoney(
        grossSalary
      ),

    basicSalary:
      roundMoney(
        basicSalary
      ),

    hra:
      roundMoney(
        hra
      ),

    da:
      roundMoney(
        da
      ),

    conveyanceAllowance:
      roundMoney(
        conveyanceAllowance
      ),

    otherAllowance:
      roundMoney(
        otherAllowance
      ),

    grossSalary:
      roundMoney(
        grossSalary
      ),
  };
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
    throw new Error(
      "Employee ID is required."
    );
  }

  if (!employee?.companyId) {
    throw new Error(
      "Employee company ID is missing."
    );
  }

  /* =======================================================
     SALARY
  ======================================================= */

  const salary =
  await getEmployeeSalaryStructure(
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

  const salaryComponents =
    getSalaryComponents(
      salary
    );

  if (
    salaryComponents.grossSalary <= 0
  ) {
    throw new Error(
      `Invalid salary structure for ${
        employee.fullName ||
        employee.employeeId ||
        employee.id
      }.`
    );
  }

  /* =======================================================
     ASSIGNMENT
  ======================================================= */

  const assignment =
    await getEmployeeAssignment(
      employee.id
    );

  /*
   * Assignment remains admin-controlled
   * and is the source of truth for attendance.
   *
   * Payroll itself does not modify assignment.
   */

  if (
    !assignment?.companyId
  ) {
    throw new Error(
      `Assignment not found for ${
        employee.fullName ||
        employee.employeeId ||
        employee.id
      }.`
    );
  }

  /*
   * Make sure payroll employee and assignment
   * belong to same company.
   */

  if (
    String(
      assignment.companyId
    ) !==
    String(
      employee.companyId
    )
  ) {
    throw new Error(
      `Employee assignment company mismatch for ${
        employee.fullName ||
        employee.employeeId ||
        employee.id
      }.`
    );
  }

  /* =======================================================
     ATTENDANCE
  ======================================================= */

  const attendanceResult =
    await getMonthlyAttendance(
      employee.id,
      year,
      month
    );

  const attendance =
    normalizeAttendanceRecords(
      attendanceResult
    );

  /* =======================================================
     EFFECTIVE DAYS
  ======================================================= */

  const effectiveStartDay =
    getEffectiveStartDay(
      employee,
      year,
      month
    );

  const effectiveEndDay =
    getEffectiveMonthEndDay(
      year,
      month
    );

  const effectiveDays =
    getEffectiveDays(
      employee,
      year,
      month
    );

  /*
   * Employee has not joined yet
   * or payroll month is completely future.
   */

  if (
    effectiveDays <= 0
  ) {
    return {
      employeeId:
        employee.employeeId ||
        employee.id,

      employeeDocId:
        employee.id,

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
      grossPayable: 0,

      status: "Processed",
    };
  }

  /* =======================================================
     COUNTERS
  ======================================================= */

  let presentDays = 0;
  let absentDays = 0;
  let weeklyOffDays = 0;
  let holidayDays = 0;
  let leaveDays = 0;

  /*
   * Keep track of processed attendance dates.
   *
   * This prevents duplicate attendance records
   * from accidentally increasing payroll days.
   */

  const processedDates =
    new Set<string>();

  /* =======================================================
     PROCESS ATTENDANCE
  ======================================================= */

  for (
    const record of attendance
  ) {
    const recordDate =
      getAttendanceDate(
        record
      );

    /*
     * Attendance without a valid date
     * cannot safely be used for payroll.
     */

    if (!recordDate) {
      continue;
    }

    /*
     * Only process requested payroll month.
     */

    if (
      !recordDate.startsWith(
        `${year}-${String(month).padStart(
          2,
          "0"
        )}-`
      )
    ) {
      continue;
    }

    /*
     * Avoid duplicate dates.
     */

    if (
      processedDates.has(
        recordDate
      )
    ) {
      continue;
    }

    const day =
      Number(
        recordDate.substring(
          8,
          10
        )
      );

    /*
     * Before joining date:
     * ignore.
     */

    if (
      day <
      effectiveStartDay
    ) {
      continue;
    }

    /*
     * Future dates:
     * ignore.
     */

    if (
      day >
      effectiveEndDay
    ) {
      continue;
    }

    /*
     * Current date itself is allowed.
     */

    processedDates.add(
      recordDate
    );

    const status =
      String(
        record?.status ||
          ""
      );

    /* -------------------------------------------------------
       PRESENT
    ------------------------------------------------------- */

    if (
      isPresentStatus(
        status
      )
    ) {
      presentDays++;
      continue;
    }

    /* -------------------------------------------------------
       ABSENT
    ------------------------------------------------------- */

    if (
      isAbsentStatus(
        status
      )
    ) {
      absentDays++;
      continue;
    }

    /* -------------------------------------------------------
       WEEKLY OFF
    ------------------------------------------------------- */

    if (
      isWeeklyOffStatus(
        status
      )
    ) {
      weeklyOffDays++;
      continue;
    }

    /* -------------------------------------------------------
       HOLIDAY
    ------------------------------------------------------- */

    if (
      isHolidayStatus(
        status
      )
    ) {
      holidayDays++;
      continue;
    }

    /* -------------------------------------------------------
       LEAVE
    ------------------------------------------------------- */

    if (
      isLeaveStatus(
        status
      )
    ) {
      leaveDays++;
      continue;
    }
  }

  /* =======================================================
     PAID DAYS
  ======================================================= */

  /*
   * Paid:
   *
   * Present
   * Weekly Off
   * Holiday
   * Approved Leave
   *
   * IMPORTANT:
   *
   * Present on Weekly Off / Holiday
   * remains Present.
   *
   * Therefore it is already included
   * in presentDays and must NOT be added
   * again as Weekly Off/Holiday.
   */

  const paidDays =
    presentDays +
    weeklyOffDays +
    holidayDays +
    leaveDays;

  /* =======================================================
     LOP DAYS
  ======================================================= */

  /*
   * Normally:
   *
   * Effective Days =
   * Present + Absent + Weekly Off +
   * Holiday + Leave
   *
   * So absent days become LOP.
   *
   * However, attendance records may be unavailable
   * for some dates because the attendance service
   * intentionally does not create future attendance.
   *
   * We therefore calculate LOP from FINAL ABSENT
   * records rather than blindly treating missing
   * attendance as absent.
   */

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

  absentDays +=
    offHolidayLop.total;

  /* =======================================================
     PER DAY SALARY
  ======================================================= */

  /*
   * Existing payroll rule:
   *
   * Gross Salary ÷ Effective Calendar Days
   */

  const perDaySalary =
    effectiveDays > 0
      ? salaryComponents.grossSalary /
        effectiveDays
      : 0;

  /* =======================================================
     LOP DEDUCTION
  ======================================================= */

  const lopDeduction =
    perDaySalary *
    lopDays;

  /* =======================================================
     GROSS PAYABLE
  ======================================================= */

  const grossPayable =
    Math.max(
      0,
      salaryComponents.grossSalary -
        lopDeduction
    );

  /* =======================================================
     WORKING DAYS
  ======================================================= */

  /*
   * Working days means days on which employee
   * actually has Present/Absent attendance status.
   */

  const workingDays =
    presentDays +
    absentDays;

  /* =======================================================
     RESULT
  ======================================================= */

  return {
    employeeId:
      employee.employeeId ||
      employee.id,

    employeeDocId:
      employee.id,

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
      roundMoney(
        perDaySalary
      ),

    lopDeduction:
      roundMoney(
        lopDeduction
      ),

    grossPayable:
      roundMoney(
        grossPayable
      ),

    status:
      "Processed",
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
    throw new Error(
      "Company ID is required."
    );
  }

  if (
    year < 2000 ||
    month < 1 ||
    month > 12
  ) {
    throw new Error(
      "Invalid payroll month/year."
    );
  }

  const employees =
    await getCompanyEmployeesForPayroll(
      companyId
    );

  const results: PayrollEmployeeResult[] =
    [];

  for (
    const employee of employees
  ) {
    try {
      /*
       * Extra company safety check.
       */

      if (
        String(
          employee?.companyId
        ) !==
        String(companyId)
      ) {
        console.warn(
          "Skipping employee because companyId does not match:",
          employee?.employeeId ||
            employee?.id
        );

        continue;
      }

      const result =
        await processEmployeePayroll(
          employee,
          year,
          month
        );

      results.push(
        result
      );
    } catch (error) {
      /*
       * One employee failure should not
       * stop entire company's payroll.
       */

      console.error(
        `Payroll failed for employee ${
          employee?.employeeId ||
          employee?.id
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
    throw new Error(
      "Company ID is required."
    );
  }

  if (
    !Array.isArray(results) ||
    results.length === 0
  ) {
    throw new Error(
      "No payroll records to save."
    );
  }

  const payrollQuery =
    query(
      collection(
        db,
        "payrollProcessing"
      ),
      where(
        "companyId",
        "==",
        companyId
      ),
      where(
        "year",
        "==",
        year
      ),
      where(
        "month",
        "==",
        month
      )
    );

  const existingSnapshot =
    await getDocs(
      payrollQuery
    );

  /* =======================================================
     UPDATE EXISTING
  ======================================================= */

  if (
    !existingSnapshot.empty
  ) {
    const existingDoc =
      existingSnapshot.docs[0];

    await updateDoc(
      existingDoc.ref,
      {
        employees:
          results,

        employeeCount:
          results.length,

        status:
          "Processed",

        updatedAt:
          Timestamp.now(),
      }
    );

    return {
      id:
        existingDoc.id,

      updated:
        true,
    };
  }

  /* =======================================================
     CREATE NEW
  ======================================================= */

  const payrollRef =
    await addDoc(
      collection(
        db,
        "payrollProcessing"
      ),
      {
        companyId,

        year,

        month,

        employeeCount:
          results.length,

        employees:
          results,

        status:
          "Processed",

        createdAt:
          Timestamp.now(),

        updatedAt:
          Timestamp.now(),
      }
    );

  return {
    id:
      payrollRef.id,

    updated:
      false,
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

  const payrollQuery =
    query(
      collection(
        db,
        "payrollProcessing"
      ),
      where(
        "companyId",
        "==",
        companyId
      ),
      where(
        "year",
        "==",
        year
      ),
      where(
        "month",
        "==",
        month
      )
    );

  const snapshot =
    await getDocs(
      payrollQuery
    );

  if (
    snapshot.empty
  ) {
    return null;
  }

  const payrollDoc =
    snapshot.docs[0];

  return {
    id:
      payrollDoc.id,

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

  if (String(currentEmployee?.status || "").toLowerCase() === "paid") {
    return { id: payrollDoc.id, alreadyPaid: true };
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
  const results =
    await processCompanyPayroll(
      companyId,
      year,
      month
    );

  if (
    results.length === 0
  ) {
    throw new Error(
      "No employee payroll could be processed."
    );
  }

  const saved =
    await savePayrollProcessing(
      companyId,
      year,
      month,
      results
    );

  return {
    ...saved,

    results,

    employeeCount:
      results.length,
  };
}