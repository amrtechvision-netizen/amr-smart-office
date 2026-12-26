import {
  addDoc,
  collection,
  doc,
  getDocs,
  getDoc,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";


/**
 * =========================================================
 * COLLECTIONS
 * =========================================================
 */

const PAYROLL_COLLECTION = "payrolls";

const SALARY_STRUCTURES_COLLECTION =
  "salaryStructures";

/**
 * =========================================================
 * PAYROLL TYPES
 * =========================================================
 */

export type PayrollStatus =
  | "Draft"
  | "Processed"
  | "Paid";

export interface Payroll {
  id?: string;

  companyId: string;

  /**
   * BUSINESS EMPLOYEE ID
   *
   * Example:
   * EPM0001
   *
   * IMPORTANT:
   * This is NOT Firestore employee document ID.
   */
  employeeId: string;

  /**
   * Optional internal Firestore employee document ID.
   *
   * Example:
   * abc123xyz
   */
  employeeDocId?: string;

  employeeName: string;

  /**
   * Optional display code.
   *
   * Kept for compatibility with existing payroll data.
   */
  employeeCode?: string;

  month: number;
  year: number;

  workingDays: number;
  presentDays: number;
  absentDays: number;
  paidLeaveDays: number;
  weeklyOffDays: number;
  holidayDays: number;

  basicSalary: number;
  grossSalary: number;
    monthlySalary?: number;
  hra?: number;
  da?: number;
  conveyanceAllowance?: number;
  otherAllowance?: number;

  totalDays?: number;
  leaveDays?: number;
  paidDays?: number;
  lopDays?: number;
  perDaySalary?: number;
  lopDeduction?: number;

  overtimeMinutes?: number;
  overtimeHours?: number;
  grossPayable?: number;

  overtimeAmount?: number;
  bonusAmount?: number;
  allowanceAmount?: number;

  pfEnabled: boolean;
  pfAmount: number;

  esiEnabled: boolean;
  esiAmount: number;

  professionalTaxEnabled: boolean;
  professionalTaxAmount: number;

  tdsEnabled: boolean;
  tdsAmount: number;

  loanEnabled: boolean;
  loanAmount: number;

  otherDeductionEnabled: boolean;
  otherDeductionAmount: number;

  totalDeductions: number;

  netSalary: number;

  status: PayrollStatus;

  processedAt?: any;
  paidAt?: any;

  createdAt?: any;
  updatedAt?: any;
}

/**
 * =========================================================
 * EMPLOYEE SALARY STRUCTURE
 * =========================================================
 */

export interface EmployeeSalaryStructure {
  id?: string;

  companyId: string;

  /**
   * BUSINESS EMPLOYEE ID
   *
   * Example:
   * EPM0001
   *
   * NEVER replace this with Firestore document ID.
   */
  employeeId: string;

  /**
   * INTERNAL FIRESTORE EMPLOYEE DOCUMENT ID
   *
   * Example:
   * 8Hj29dk...
   *
   * Optional for compatibility.
   */
  employeeDocId?: string;

  year: number;

  /**
   * Total monthly salary entered by admin.
   *
   * Example:
   * ₹30,000
   */
  monthlySalary: number;

  /**
   * Earnings
   */
  basicSalary: number;
  hra: number;
  da: number;
  conveyanceAllowance: number;
  medicalAllowance: number;
  specialAllowance: number;
  otherAllowance: number;

  /**
   * Deductions
   */
  pfEnabled: boolean;
  pfAmount: number;

  esiEnabled: boolean;
  esiAmount: number;

  professionalTaxEnabled: boolean;
  professionalTaxAmount: number;

  tdsEnabled: boolean;
  tdsAmount: number;

  loanEnabled: boolean;
  loanAmount: number;

  otherDeductionEnabled: boolean;
  otherDeductionAmount: number;

  /**
   * Calculated
   */
  grossSalary?: number;
  totalDeduction?: number;
  netSalary?: number;

  createdAt?: any;
  updatedAt?: any;
}

/**
 * =========================================================
 * NORMALIZE COMPANY ID
 * =========================================================
 */

function normalizeCompanyId(
  value: string | undefined | null
): string {
  return String(value || "")
    .trim()
    .toUpperCase();
}

/**
 * =========================================================
 * NORMALIZE EMPLOYEE BUSINESS ID
 * =========================================================
 *
 * IMPORTANT:
 *
 * Employee ID is the business ID.
 *
 * Example:
 *
 * EPM0001
 *
 * We DO NOT convert it to Firestore document ID.
 */

function normalizeEmployeeId(
  value: string | undefined | null
): string {
  return String(value || "").trim();
}

/**
 * =========================================================
 * NORMALIZE EMPLOYEE DOC ID
 * =========================================================
 */

function normalizeEmployeeDocId(
  value: string | undefined | null
): string {
  return String(value || "").trim();
}

function normalizeProcessingPayroll(
  batchId: string,
  companyId: string,
  employee: any
): Payroll {
  const employeeId = normalizeEmployeeId(
    employee?.employeeId
  );

  const employeeDocId = normalizeEmployeeDocId(
    employee?.employeeDocId
  );

  const status: PayrollStatus =
    employee?.status === "Paid"
      ? "Paid"
      : employee?.status === "Processed"
        ? "Processed"
        : "Draft";

  const grossSalary = Number(
    employee?.grossSalary || 0
  );

  const lopDeduction = Number(
    employee?.lopDeduction || 0
  );

  const overtimeAmount = Number(
    employee?.overtimeAmount || 0
  );

  const grossPayable = Number(
    employee?.grossPayable ??
      Math.max(0, grossSalary - lopDeduction) +
        overtimeAmount
  );

  const allowanceAmount =
    Number(employee?.hra || 0) +
    Number(employee?.da || 0) +
    Number(employee?.conveyanceAllowance || 0) +
    Number(employee?.otherAllowance || 0);

  return {
    id: `processing:${batchId}:${employeeDocId || employeeId}`,

    companyId: normalizeCompanyId(companyId),

    employeeId,
    employeeDocId,
    employeeName: employee?.employeeName || "",
    employeeCode: employeeId,

    month: Number(employee?.month || 0),
    year: Number(employee?.year || 0),

    workingDays: Number(employee?.workingDays || 0),
    presentDays: Number(employee?.presentDays || 0),
    absentDays: Number(employee?.absentDays || 0),
    paidLeaveDays: Number(employee?.leaveDays || 0),
    weeklyOffDays: Number(employee?.weeklyOffDays || 0),
    holidayDays: Number(employee?.holidayDays || 0),

    basicSalary: Number(employee?.basicSalary || 0),
    grossSalary,

    monthlySalary: Number(employee?.monthlySalary || grossSalary),
    hra: Number(employee?.hra || 0),
    da: Number(employee?.da || 0),
    conveyanceAllowance: Number(
      employee?.conveyanceAllowance || 0
    ),
    otherAllowance: Number(employee?.otherAllowance || 0),

    overtimeMinutes: Number(employee?.overtimeMinutes || 0),
    overtimeHours: Number(employee?.overtimeHours || 0),
    overtimeAmount,

    bonusAmount: 0,
    allowanceAmount,

    pfEnabled: false,
    pfAmount: 0,

    esiEnabled: false,
    esiAmount: 0,

    professionalTaxEnabled: false,
    professionalTaxAmount: 0,

    tdsEnabled: false,
    tdsAmount: 0,

    loanEnabled: false,
    loanAmount: 0,

    otherDeductionEnabled: false,
    otherDeductionAmount: 0,

    lopDays: Number(employee?.lopDays || 0),
    lopDeduction,
    perDaySalary: Number(employee?.perDaySalary || 0),

    totalDeductions: lopDeduction,
    grossPayable,
    netSalary: grossPayable,

    status,

    processedAt: employee?.processedAt,
    paidAt: employee?.paidAt,
    createdAt: employee?.createdAt,
    updatedAt: employee?.updatedAt,
  };
}

function getPayrollUniqueKey(payroll: Payroll): string {
  return [
    normalizeCompanyId(payroll.companyId),
    normalizeEmployeeId(payroll.employeeId),
    Number(payroll.year),
    Number(payroll.month),
  ].join("_");
}

function mergePayrollRecords(
  legacyPayrolls: Payroll[],
  processingPayrolls: Payroll[]
): Payroll[] {
  const records = new Map<string, Payroll>();

  legacyPayrolls.forEach((payroll) => {
    records.set(getPayrollUniqueKey(payroll), payroll);
  });

  // Latest payrollProcessing data takes priority.
  processingPayrolls.forEach((payroll) => {
    records.set(getPayrollUniqueKey(payroll), payroll);
  });

  return Array.from(records.values()).sort((a, b) => {
    if (a.year !== b.year) {
      return Number(b.year) - Number(a.year);
    }

    return Number(b.month) - Number(a.month);
  });
}
/**
 * =========================================================
 * NORMALIZE YEAR
 * =========================================================
 */

function normalizeYear(
  value: number | string | undefined | null
): number {
  return Number(value || 0);
}

/**
 * =========================================================
 * CALCULATE GROSS SALARY
 * =========================================================
 *
 * Gross Salary =
 *
 * Basic
 * + HRA
 * + DA
 * + Conveyance
 * + Medical
 * + Special
 * + Other Allowance
 */

export function calculateGrossSalary(
  basicSalary: number,
  hra: number,
  otherAllowances: number,
  salary: Partial<EmployeeSalaryStructure> = {}
): number {
  const basic =
    Number(basicSalary || 0);

  const hraAmount =
    Number(hra || 0);

  const da =
    Number(salary.da || 0);

  const conveyance =
    Number(
      salary.conveyanceAllowance || 0
    );

  const medical =
    Number(
      salary.medicalAllowance || 0
    );

  const special =
    Number(
      salary.specialAllowance || 0
    );

  const other =
    Number(otherAllowances || 0);

  return (
    basic +
    hraAmount +
    da +
    conveyance +
    medical +
    special +
    other
  );
}

/**
 * =========================================================
 * CALCULATE TOTAL DEDUCTION
 * =========================================================
 */

export function calculateTotalDeduction(
  salary: Partial<EmployeeSalaryStructure>
): number {
  let total = 0;

  if (salary.pfEnabled) {
    total += Number(
      salary.pfAmount || 0
    );
  }

  if (salary.esiEnabled) {
    total += Number(
      salary.esiAmount || 0
    );
  }

  if (
    salary.professionalTaxEnabled
  ) {
    total += Number(
      salary.professionalTaxAmount || 0
    );
  }

  if (salary.tdsEnabled) {
    total += Number(
      salary.tdsAmount || 0
    );
  }

  if (salary.loanEnabled) {
    total += Number(
      salary.loanAmount || 0
    );
  }

  if (
    salary.otherDeductionEnabled
  ) {
    total += Number(
      salary.otherDeductionAmount || 0
    );
  }

  return total;
}

/**
 * =========================================================
 * CALCULATE NET SALARY
 * =========================================================
 */

export function calculateNetSalary(
  grossSalary: number,
  totalDeduction: number
): number {
  const gross =
    Number(grossSalary || 0);

  const deduction =
    Number(totalDeduction || 0);

  return Math.max(
    0,
    gross - deduction
  );
}

/**
 * =========================================================
 * NORMALIZE SALARY STRUCTURE
 * =========================================================
 */

function normalizeSalaryStructure(
  data: any,
  id?: string
): EmployeeSalaryStructure {
  const basicSalary =
    Number(data?.basicSalary || 0);

  const hra =
    Number(data?.hra || 0);

  const da =
    Number(data?.da || 0);

  const conveyanceAllowance =
    Number(
      data?.conveyanceAllowance || 0
    );

  const medicalAllowance =
    Number(
      data?.medicalAllowance || 0
    );

  const specialAllowance =
    Number(
      data?.specialAllowance || 0
    );

  const otherAllowance =
    Number(
      data?.otherAllowance || 0
    );

  /**
   * Calculate gross from breakup.
   */

  const calculatedGrossSalary =
    calculateGrossSalary(
      basicSalary,
      hra,
      otherAllowance,
      {
        da,
        conveyanceAllowance,
        medicalAllowance,
        specialAllowance,
      }
    );

  /**
   * Monthly salary.
   */

  const monthlySalary =
    Number(
      data?.monthlySalary ??
        calculatedGrossSalary
    );

  /**
   * Gross salary.
   */

  const savedGross =
    Number(
      data?.grossSalary
    );

  const grossSalary =
    Number.isFinite(savedGross) &&
    savedGross >= 0
      ? savedGross
      : calculatedGrossSalary;

  /**
   * DEDUCTIONS
   */

  const pfEnabled =
    Boolean(data?.pfEnabled);

  const esiEnabled =
    Boolean(data?.esiEnabled);

  const professionalTaxEnabled =
    Boolean(
      data?.professionalTaxEnabled
    );

  const tdsEnabled =
    Boolean(data?.tdsEnabled);

  const loanEnabled =
    Boolean(data?.loanEnabled);

  const otherDeductionEnabled =
    Boolean(
      data?.otherDeductionEnabled
    );

  const pfAmount =
    pfEnabled
      ? Number(data?.pfAmount || 0)
      : 0;

  const esiAmount =
    esiEnabled
      ? Number(data?.esiAmount || 0)
      : 0;

  const professionalTaxAmount =
    professionalTaxEnabled
      ? Number(
          data?.professionalTaxAmount || 0
        )
      : 0;

  const tdsAmount =
    tdsEnabled
      ? Number(data?.tdsAmount || 0)
      : 0;

  const loanAmount =
    loanEnabled
      ? Number(data?.loanAmount || 0)
      : 0;

  const otherDeductionAmount =
    otherDeductionEnabled
      ? Number(
          data?.otherDeductionAmount || 0
        )
      : 0;

  const calculatedTotalDeduction =
    pfAmount +
    esiAmount +
    professionalTaxAmount +
    tdsAmount +
    loanAmount +
    otherDeductionAmount;

  const totalDeduction =
    Number(
      data?.totalDeduction ??
        calculatedTotalDeduction
    );

  const netSalary =
    calculateNetSalary(
      grossSalary,
      totalDeduction
    );

  /**
   * IMPORTANT:
   *
   * employeeId = BUSINESS EMPLOYEE ID
   *
   * employeeDocId = INTERNAL FIRESTORE DOC ID
   */

  return {
    id,

    companyId:
      normalizeCompanyId(
        data?.companyId
      ),

    employeeId:
      normalizeEmployeeId(
        data?.employeeId
      ),

    employeeDocId:
      normalizeEmployeeDocId(
        data?.employeeDocId
      ) || undefined,

    year:
      Number(data?.year || 0),

    monthlySalary,

    basicSalary,
    hra,
    da,
    conveyanceAllowance,
    medicalAllowance,
    specialAllowance,
    otherAllowance,

    grossSalary,

    pfEnabled,
    pfAmount,

    esiEnabled,
    esiAmount,

    professionalTaxEnabled,
    professionalTaxAmount,

    tdsEnabled,
    tdsAmount,

    loanEnabled,
    loanAmount,

    otherDeductionEnabled,
    otherDeductionAmount,

    totalDeduction,

    netSalary,

    createdAt:
      data?.createdAt,

    updatedAt:
      data?.updatedAt,
  };
}

/**
 * =========================================================
 * GET EMPLOYEE SALARY STRUCTURE
 * =========================================================
 *
 * PRIMARY LOOKUP:
 *
 * companyId
 * +
 * employeeId = BUSINESS EMPLOYEE ID
 * +
 * year
 *
 * Example:
 *
 * companyId = COMP001
 * employeeId = EPM0001
 * year = 2026
 *
 * IMPORTANT:
 *
 * New architecture always uses EPM0001.
 *
 * Legacy fallback:
 *
 * If old records were incorrectly saved using
 * Firestore document ID, we can still find them
 * using employeeDocId.
 */

export async function getEmployeeSalaryStructure(
  companyId: string,
  employeeId: string,
  year: number,
  employeeDocId?: string
): Promise<EmployeeSalaryStructure | null> {
  const normalizedCompanyId =
    normalizeCompanyId(companyId);

  const normalizedEmployeeId =
    normalizeEmployeeId(employeeId);

  const normalizedEmployeeDocId =
    normalizeEmployeeDocId(
      employeeDocId
    );

  const normalizedYear =
    normalizeYear(year);

  console.log(
    "========================================"
  );

  console.log(
    "🔎 SALARY STRUCTURE LOOKUP"
  );

  console.log(
    "companyId:",
    normalizedCompanyId
  );

  console.log(
    "employeeId BUSINESS:",
    normalizedEmployeeId
  );

  console.log(
    "employeeDocId INTERNAL:",
    normalizedEmployeeDocId
  );

  console.log(
    "year:",
    normalizedYear
  );

  console.log(
    "========================================"
  );

  if (
    !normalizedCompanyId ||
    !normalizedEmployeeId ||
    !normalizedYear
  ) {
    console.error(
      "❌ INVALID SALARY STRUCTURE LOOKUP:",
      {
        companyId,
        employeeId,
        employeeDocId,
        year,
      }
    );

    return null;
  }

  const salaryCollection =
    collection(
      db,
      SALARY_STRUCTURES_COLLECTION
    );

  /**
   * =======================================================
   * 1. PRIMARY LOOKUP
   *
   * employeeId = EPM0001
   * =======================================================
   */

  try {
    const businessQuery =
      query(
        salaryCollection,

        where(
          "companyId",
          "==",
          normalizedCompanyId
        ),

        where(
          "employeeId",
          "==",
          normalizedEmployeeId
        ),

        where(
          "year",
          "==",
          normalizedYear
        ),

        limit(1)
      );

    const snapshot =
      await getDocs(
        businessQuery
      );

    console.log(
      "🔎 BUSINESS EMPLOYEE ID RESULT:",
      {
        found: !snapshot.empty,
        count: snapshot.size,
        employeeId:
          normalizedEmployeeId,
      }
    );

    if (!snapshot.empty) {
      const salaryDoc =
        snapshot.docs[0];

      return normalizeSalaryStructure(
        salaryDoc.data(),
        salaryDoc.id
      );
    }
  } catch (error) {
    console.error(
      "❌ BUSINESS EMPLOYEE ID SALARY LOOKUP ERROR:",
      error
    );
  }

  /**
   * =======================================================
   * 2. LEGACY LOOKUP
   *
   * Old records may have:
   *
   * employeeId = Firestore employee document ID
   *
   * This is ONLY fallback.
   * New records will NEVER use this.
   * =======================================================
   */

  if (
    normalizedEmployeeDocId &&
    normalizedEmployeeDocId !==
      normalizedEmployeeId
  ) {
    try {
      const legacyQuery =
        query(
          salaryCollection,

          where(
            "companyId",
            "==",
            normalizedCompanyId
          ),

          where(
            "employeeId",
            "==",
            normalizedEmployeeDocId
          ),

          where(
            "year",
            "==",
            normalizedYear
          ),

          limit(1)
        );

      const legacySnapshot =
        await getDocs(
          legacyQuery
        );

      console.log(
        "🔎 LEGACY DOC ID SALARY RESULT:",
        {
          found:
            !legacySnapshot.empty,
          count:
            legacySnapshot.size,
          employeeDocId:
            normalizedEmployeeDocId,
        }
      );

      if (
        !legacySnapshot.empty
      ) {
        const salaryDoc =
          legacySnapshot.docs[0];

        console.warn(
          "⚠️ LEGACY SALARY RECORD FOUND USING FIRESTORE DOC ID:",
          salaryDoc.id
        );

        return normalizeSalaryStructure(
          salaryDoc.data(),
          salaryDoc.id
        );
      }
    } catch (error) {
      console.error(
        "❌ LEGACY SALARY LOOKUP ERROR:",
        error
      );
    }
  }

  /**
   * =======================================================
   * 3. FINAL LEGACY FALLBACK
   *
   * Search company/year and compare:
   *
   * employeeId
   * employeeDocId
   * employeeBusinessId
   * employee.employeeId
   * employee.employeeDocId
   *
   * This protects older records.
   * =======================================================
   */

  try {
    const fallbackQuery =
      query(
        salaryCollection,

        where(
          "companyId",
          "==",
          normalizedCompanyId
        ),

        where(
          "year",
          "==",
          normalizedYear
        )
      );

    const fallbackSnapshot =
      await getDocs(
        fallbackQuery
      );

    for (
      const salaryDoc of
        fallbackSnapshot.docs
    ) {
      const salaryData =
        salaryDoc.data();

      const possibleIds = [
        normalizeEmployeeId(
          salaryData?.employeeId
        ),

        normalizeEmployeeId(
          salaryData?.employeeBusinessId
        ),

        normalizeEmployeeDocId(
          salaryData?.employeeDocId
        ),

        normalizeEmployeeId(
          salaryData?.employee?.employeeId
        ),

        normalizeEmployeeDocId(
          salaryData?.employee?.employeeDocId
        ),

        normalizeEmployeeDocId(
          salaryData?.employee?.id
        ),
      ].filter(Boolean);

      /**
       * Business ID has priority.
       */

      if (
        possibleIds.includes(
          normalizedEmployeeId
        )
      ) {
        console.log(
          "✅ SALARY FOUND USING BUSINESS ID FALLBACK:",
          salaryDoc.id
        );

        return normalizeSalaryStructure(
          salaryData,
          salaryDoc.id
        );
      }

      /**
       * Internal document ID fallback.
       */

      if (
        normalizedEmployeeDocId &&
        possibleIds.includes(
          normalizedEmployeeDocId
        )
      ) {
        console.warn(
          "⚠️ SALARY FOUND USING DOC ID FALLBACK:",
          salaryDoc.id
        );

        return normalizeSalaryStructure(
          salaryData,
          salaryDoc.id
        );
      }
    }
  } catch (error) {
    console.error(
      "❌ FINAL SALARY LOOKUP ERROR:",
      error
    );
  }

  /**
   * =======================================================
   * NOT FOUND
   * =======================================================
   */

  console.error(
    "❌ SALARY STRUCTURE NOT FOUND:",
    {
      companyId:
        normalizedCompanyId,

      employeeId:
        normalizedEmployeeId,

      employeeDocId:
        normalizedEmployeeDocId,

      year:
        normalizedYear,
    }
  );

  return null;
}

/**
 * =========================================================
 * SAVE EMPLOYEE SALARY STRUCTURE
 * =========================================================
 *
 * IMPORTANT:
 *
 * salary.employeeId MUST be:
 *
 * EPM0001
 *
 * NOT:
 *
 * Firestore document ID.
 */

export async function saveEmployeeSalaryStructure(
  salary: EmployeeSalaryStructure
) {
  const companyId =
    normalizeCompanyId(
      salary.companyId
    );

  const employeeId =
    normalizeEmployeeId(
      salary.employeeId
    );

  const employeeDocId =
    normalizeEmployeeDocId(
      salary.employeeDocId
    );

  const year =
    Number(salary.year);

  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!employeeId) {
    throw new Error(
      "Employee Business ID is required. Example: EPM0001."
    );
  }

  if (!year) {
    throw new Error(
      "Salary year is required."
    );
  }

  /**
   * =======================================================
   * FIND EXISTING
   *
   * PRIMARY:
   * EPM0001
   *
   * LEGACY:
   * Firestore doc ID
   * =======================================================
   */

  const existing =
    await getEmployeeSalaryStructure(
      companyId,
      employeeId,
      year,
      employeeDocId
    );

  /**
   * =======================================================
   * GROSS
   * =======================================================
   */

  const grossSalary =
    calculateGrossSalary(
      Number(
        salary.basicSalary || 0
      ),

      Number(
        salary.hra || 0
      ),

      Number(
        salary.otherAllowance || 0
      ),

      salary
    );

  /**
   * =======================================================
   * DEDUCTION
   * =======================================================
   */

  const totalDeduction =
    calculateTotalDeduction(
      salary
    );

  /**
   * =======================================================
   * NET
   * =======================================================
   */

  const netSalary =
    calculateNetSalary(
      grossSalary,
      totalDeduction
    );

  /**
   * =======================================================
   * MONTHLY SALARY
   * =======================================================
   */

  const monthlySalary =
    Number(
      salary.monthlySalary ||
        grossSalary ||
        0
    );

  /**
   * =======================================================
   * FIRESTORE DATA
   * =======================================================
   *
   * IMPORTANT:
   *
   * employeeId:
   * EPM0001
   *
   * employeeDocId:
   * Firestore internal document ID
   *
   * Both remain separate.
   */

  const salaryData = {
    companyId,

    /**
     * BUSINESS ID
     */
    employeeId,

    /**
     * INTERNAL DOC ID
     */
    ...(employeeDocId
      ? {
          employeeDocId,
        }
      : {}),

    year,

    monthlySalary,

    /**
     * =====================================================
     * EARNINGS
     * =====================================================
     */

    basicSalary:
      Number(
        salary.basicSalary || 0
      ),

    hra:
      Number(
        salary.hra || 0
      ),

    da:
      Number(
        salary.da || 0
      ),

    conveyanceAllowance:
      Number(
        salary.conveyanceAllowance || 0
      ),

    medicalAllowance:
      Number(
        salary.medicalAllowance || 0
      ),

    specialAllowance:
      Number(
        salary.specialAllowance || 0
      ),

    otherAllowance:
      Number(
        salary.otherAllowance || 0
      ),

    /**
     * =====================================================
     * PF
     * =====================================================
     */

    pfEnabled:
      Boolean(
        salary.pfEnabled
      ),

    pfAmount:
      salary.pfEnabled
        ? Number(
            salary.pfAmount || 0
          )
        : 0,

    /**
     * =====================================================
     * ESI
     * =====================================================
     */

    esiEnabled:
      Boolean(
        salary.esiEnabled
      ),

    esiAmount:
      salary.esiEnabled
        ? Number(
            salary.esiAmount || 0
          )
        : 0,

    /**
     * =====================================================
     * PROFESSIONAL TAX
     * =====================================================
     */

    professionalTaxEnabled:
      Boolean(
        salary.professionalTaxEnabled
      ),

    professionalTaxAmount:
      salary.professionalTaxEnabled
        ? Number(
            salary.professionalTaxAmount || 0
          )
        : 0,

    /**
     * =====================================================
     * TDS
     * =====================================================
     */

    tdsEnabled:
      Boolean(
        salary.tdsEnabled
      ),

    tdsAmount:
      salary.tdsEnabled
        ? Number(
            salary.tdsAmount || 0
          )
        : 0,

    /**
     * =====================================================
     * LOAN
     * =====================================================
     */

    loanEnabled:
      Boolean(
        salary.loanEnabled
      ),

    loanAmount:
      salary.loanEnabled
        ? Number(
            salary.loanAmount || 0
          )
        : 0,

    /**
     * =====================================================
     * OTHER DEDUCTION
     * =====================================================
     */

    otherDeductionEnabled:
      Boolean(
        salary.otherDeductionEnabled
      ),

    otherDeductionAmount:
      salary.otherDeductionEnabled
        ? Number(
            salary.otherDeductionAmount || 0
          )
        : 0,

    /**
     * =====================================================
     * CALCULATED
     * =====================================================
     */

    grossSalary,

    totalDeduction,

    netSalary,

    updatedAt:
      serverTimestamp(),
  };

  console.log(
    "💾 SAVING SALARY STRUCTURE:",
    {
      ...salaryData,

      /**
       * Explicit debug information
       */
      businessEmployeeId:
        employeeId,

      internalEmployeeDocId:
        employeeDocId || null,
    }
  );

  /**
   * =======================================================
   * UPDATE EXISTING
   * =======================================================
   */

  if (existing?.id) {
    await updateDoc(
      doc(
        db,
        SALARY_STRUCTURES_COLLECTION,
        existing.id
      ),
      salaryData
    );

    console.log(
      "✅ SALARY STRUCTURE UPDATED:",
      {
        id:
          existing.id,

        employeeId,

        employeeDocId,

        year,

        monthlySalary,

        grossSalary,

        totalDeduction,

        netSalary,
      }
    );

    return {
      id:
        existing.id,

      updated: true,

      employeeId,

      employeeDocId,

      monthlySalary,

      grossSalary,

      totalDeduction,

      netSalary,
    };
  }

  /**
   * =======================================================
   * CREATE NEW
   * =======================================================
   */

  const salaryRef =
    await addDoc(
      collection(
        db,
        SALARY_STRUCTURES_COLLECTION
      ),
      {
        ...salaryData,

        createdAt:
          serverTimestamp(),
      }
    );

  console.log(
    "✅ SALARY STRUCTURE CREATED:",
    {
      id:
        salaryRef.id,

      employeeId,

      employeeDocId,

      year,

      monthlySalary,

      grossSalary,

      totalDeduction,

      netSalary,
    }
  );

  return {
    id:
      salaryRef.id,

    updated: false,

    employeeId,

    employeeDocId,

    monthlySalary,

    grossSalary,

    totalDeduction,

    netSalary,
  };
}

/**
 * =========================================================
 * GET ALL EMPLOYEE SALARY STRUCTURES
 * =========================================================
 */

export async function getEmployeeSalaryStructures(
  companyId: string
): Promise<EmployeeSalaryStructure[]> {
  const normalizedCompanyId =
    normalizeCompanyId(companyId);

  if (!normalizedCompanyId) {
    return [];
  }

  const q =
    query(
      collection(
        db,
        SALARY_STRUCTURES_COLLECTION
      ),

      where(
        "companyId",
        "==",
        normalizedCompanyId
      )
    );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (salaryDoc) =>
      normalizeSalaryStructure(
        salaryDoc.data(),
        salaryDoc.id
      )
  );
}

/**
 * =========================================================
 * GET SALARY STRUCTURES BY YEAR
 * =========================================================
 */

export async function getEmployeeSalaryStructuresByYear(
  companyId: string,
  year: number
): Promise<EmployeeSalaryStructure[]> {
  const normalizedCompanyId =
    normalizeCompanyId(companyId);

  const normalizedYear =
    Number(year);

  if (
    !normalizedCompanyId ||
    !normalizedYear
  ) {
    return [];
  }

  const q =
    query(
      collection(
        db,
        SALARY_STRUCTURES_COLLECTION
      ),

      where(
        "companyId",
        "==",
        normalizedCompanyId
      ),

      where(
        "year",
        "==",
        normalizedYear
      )
    );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (salaryDoc) =>
      normalizeSalaryStructure(
        salaryDoc.data(),
        salaryDoc.id
      )
  );
}

/**
 * =========================================================
 * GET ALL PAYROLLS
 * =========================================================
 *
 * Super Admin:
 * All companies payroll records.
 *
 * IMPORTANT:
 *
 * employeeId = BUSINESS EMPLOYEE ID
 *
 * Example:
 * EPM0001
 */

export async function getAllPayrolls(): Promise<Payroll[]> {
  const payrollCollection =
    collection(
      db,
      PAYROLL_COLLECTION
    );

  const snapshot =
    await getDocs(
      payrollCollection
    );

  return snapshot.docs.map(
    (payrollDoc) => {
      const data =
        payrollDoc.data();

      return {
        id:
          payrollDoc.id,

        companyId:
          normalizeCompanyId(
            data?.companyId
          ),

        /**
         * BUSINESS EMPLOYEE ID
         */
        employeeId:
          normalizeEmployeeId(
            data?.employeeId
          ),

        /**
         * INTERNAL DOC ID
         */
        employeeDocId:
          normalizeEmployeeDocId(
            data?.employeeDocId
          ) || undefined,

        employeeName:
          String(
            data?.employeeName || ""
          ).trim(),

        employeeCode:
          data?.employeeCode
            ? String(
                data.employeeCode
              ).trim()
            : undefined,

        month:
          Number(
            data?.month || 0
          ),

        year:
          Number(
            data?.year || 0
          ),

        workingDays:
          Number(
            data?.workingDays || 0
          ),

        presentDays:
          Number(
            data?.presentDays || 0
          ),

        absentDays:
          Number(
            data?.absentDays || 0
          ),

        paidLeaveDays:
          Number(
            data?.paidLeaveDays || 0
          ),

        weeklyOffDays:
          Number(
            data?.weeklyOffDays || 0
          ),

        holidayDays:
          Number(
            data?.holidayDays || 0
          ),

        basicSalary:
          Number(
            data?.basicSalary || 0
          ),

        grossSalary:
          Number(
            data?.grossSalary || 0
          ),

        overtimeAmount:
          Number(
            data?.overtimeAmount || 0
          ),

        bonusAmount:
          Number(
            data?.bonusAmount || 0
          ),

        allowanceAmount:
          Number(
            data?.allowanceAmount || 0
          ),

        pfEnabled:
          Boolean(
            data?.pfEnabled
          ),

        pfAmount:
          Number(
            data?.pfAmount || 0
          ),

        esiEnabled:
          Boolean(
            data?.esiEnabled
          ),

        esiAmount:
          Number(
            data?.esiAmount || 0
          ),

        professionalTaxEnabled:
          Boolean(
            data?.professionalTaxEnabled
          ),

        professionalTaxAmount:
          Number(
            data?.professionalTaxAmount || 0
          ),

        tdsEnabled:
          Boolean(
            data?.tdsEnabled
          ),

        tdsAmount:
          Number(
            data?.tdsAmount || 0
          ),

        loanEnabled:
          Boolean(
            data?.loanEnabled
          ),

        loanAmount:
          Number(
            data?.loanAmount || 0
          ),

        otherDeductionEnabled:
          Boolean(
            data?.otherDeductionEnabled
          ),

        otherDeductionAmount:
          Number(
            data?.otherDeductionAmount || 0
          ),

        totalDeductions:
          Number(
            data?.totalDeductions || 0
          ),

        netSalary:
          Number(
            data?.netSalary || 0
          ),

        status:
          data?.status ===
            "Processed" ||
          data?.status === "Paid"
            ? data.status
            : "Draft",

        processedAt:
          data?.processedAt,

        paidAt:
          data?.paidAt,

        createdAt:
          data?.createdAt,

        updatedAt:
          data?.updatedAt,
      };
    }
  );
}

/**
 * =========================================================
 * GET COMPANY PAYROLLS BY MONTH + YEAR
 * =========================================================
 */

export async function getCompanyPayrolls(
  companyId: string,
  month?: number,
  year?: number
): Promise<Payroll[]> {
  if (!companyId) {
    return [];
  }

  const normalizedCompanyId = normalizeCompanyId(companyId);

  const constraints: any[] = [
    where("companyId", "==", normalizedCompanyId),
  ];

  if (month) {
    constraints.push(where("month", "==", Number(month)));
  }

  if (year) {
    constraints.push(where("year", "==", Number(year)));
  }

  const legacyQuery = query(
    collection(db, PAYROLL_COLLECTION),
    ...constraints
  );

  const processingQuery = query(
    collection(db, "payrollProcessing"),
    ...constraints
  );

  const [legacySnapshot, processingSnapshot] =
    await Promise.all([
      getDocs(legacyQuery),
      getDocs(processingQuery),
    ]);

  const legacyPayrolls = legacySnapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  })) as Payroll[];

  const processingPayrolls: Payroll[] = [];

  processingSnapshot.docs.forEach((batchDoc) => {
    const batch = batchDoc.data();

    const employees = Array.isArray(batch.employees)
      ? batch.employees
      : [];

    employees.forEach((employee: any) => {
      processingPayrolls.push(
        normalizeProcessingPayroll(
          batchDoc.id,
          batch.companyId,
          {
            ...employee,
            month: employee.month || batch.month,
            year: employee.year || batch.year,
          }
        )
      );
    });
  });

  return mergePayrollRecords(
    legacyPayrolls,
    processingPayrolls
  );
}
/**
 * =========================================================
 * SUPER ADMIN - GET ALL PAYROLLS
 * =========================================================
 *
 * Super Admin can view payroll records
 * of all companies.
 */

export async function getAllPayrollsForSuperAdmin(): Promise<
  Payroll[]
> {
  try {
    const [legacySnapshot, processingSnapshot] =
      await Promise.all([
        getDocs(collection(db, PAYROLL_COLLECTION)),
        getDocs(collection(db, "payrollProcessing")),
      ]);

    const legacyPayrolls = legacySnapshot.docs.map((item) => ({
      id: item.id,
      ...item.data(),
    })) as Payroll[];

    const processingPayrolls: Payroll[] = [];

    processingSnapshot.docs.forEach((batchDoc) => {
      const batch = batchDoc.data();

      const employees = Array.isArray(batch.employees)
        ? batch.employees
        : [];

      employees.forEach((employee: any) => {
        processingPayrolls.push(
          normalizeProcessingPayroll(
            batchDoc.id,
            batch.companyId,
            {
              ...employee,
              month: employee.month || batch.month,
              year: employee.year || batch.year,
            }
          )
        );
      });
    });

    return mergePayrollRecords(
      legacyPayrolls,
      processingPayrolls
    );
  } catch (error) {
    console.error(
      "FAILED TO LOAD ALL PAYROLLS:",
      error
    );

    throw error;
  }
}

/**
 * =========================================================
 * SUPER ADMIN - PAYROLL SUMMARY
 * =========================================================
 */

export interface SuperAdminPayrollSummary {
  totalPayrollRecords: number;

  totalCompanies: number;

  totalGrossSalary: number;

  totalDeductions: number;

  totalNetSalary: number;

  processedPayrolls: number;

  paidPayrolls: number;

  draftPayrolls: number;
}

export function calculateSuperAdminPayrollSummary(
  payrolls: Payroll[]
): SuperAdminPayrollSummary {
  const companyIds =
    new Set(
      payrolls
        .map(
          (item) =>
            item.companyId
        )
        .filter(Boolean)
    );

  return {
    totalPayrollRecords:
      payrolls.length,

    totalCompanies:
      companyIds.size,

    totalGrossSalary:
      payrolls.reduce(
        (total, item) =>
          total +
          Number(
            item.grossSalary || 0
          ),
        0
      ),

    totalDeductions:
      payrolls.reduce(
        (total, item) =>
          total +
          Number(
            item.totalDeductions || 0
          ),
        0
      ),

    totalNetSalary:
      payrolls.reduce(
        (total, item) =>
          total +
          Number(
            item.netSalary || 0
          ),
        0
      ),

    processedPayrolls:
      payrolls.filter(
        (item) =>
          item.status ===
          "Processed"
      ).length,

    paidPayrolls:
      payrolls.filter(
        (item) =>
          item.status ===
          "Paid"
      ).length,

    draftPayrolls:
      payrolls.filter(
        (item) =>
          item.status ===
          "Draft"
      ).length,
  };
}
/**
 * =========================================================
 * GET PAYROLL BY ID
 * =========================================================
 *
 * Super Admin Payroll Details
 *
 * Supports:
 * 1. Firestore document ID
 * 2. Payroll documents where custom id matches
 * =========================================================
 */

export async function getPayrollById(
  payrollId: string
): Promise<Payroll | null> {
  if (!payrollId?.trim()) {
    console.error(
      "❌ EMPTY PAYROLL ID RECEIVED"
    );

    return null;
  }

  const normalizedPayrollId =
    decodeURIComponent(
      payrollId.trim()
    );

  console.log(
    "🔥 GET PAYROLL BY ID:",
    normalizedPayrollId
  );

  try {
        // Payroll record stored inside payrollProcessing batch.
    if (normalizedPayrollId.startsWith("processing:")) {
      const parts = normalizedPayrollId.split(":");
      const batchId = parts[1];
      const employeeIdentifier = parts.slice(2).join(":");

      if (batchId && employeeIdentifier) {
        const batchRef = doc(
          db,
          "payrollProcessing",
          batchId
        );

        const batchSnapshot = await getDoc(batchRef);

        if (batchSnapshot.exists()) {
          const batch = batchSnapshot.data();

          const employees = Array.isArray(batch.employees)
            ? batch.employees
            : [];

          const employee = employees.find(
            (item: any) =>
              String(item?.employeeDocId || item?.employeeId || "") ===
              employeeIdentifier
          );

          if (employee) {
            return normalizeProcessingPayroll(
              batchSnapshot.id,
              batch.companyId,
              {
                ...employee,
                month: employee.month || batch.month,
                year: employee.year || batch.year,
              }
            );
          }
        }
      }
    }
    /**
     * =====================================================
     * METHOD 1
     * DIRECT FIRESTORE DOCUMENT ID
     * =====================================================
     */

    const directRef = doc(
      db,
      PAYROLL_COLLECTION,
      normalizedPayrollId
    );

    const directSnapshot =
      await getDoc(directRef);

    if (directSnapshot.exists()) {
      console.log(
        "✅ PAYROLL FOUND BY DOCUMENT ID:",
        directSnapshot.id
      );

      return {
        id: directSnapshot.id,
        ...directSnapshot.data(),
      } as Payroll;
    }

    /**
     * =====================================================
     * METHOD 2
     * SEARCH ALL PAYROLLS
     *
     * Avoid depending on custom "id" field.
     * =====================================================
     */

    const snapshot =
      await getDocs(
        collection(
          db,
          PAYROLL_COLLECTION
        )
      );

    const foundPayroll =
      snapshot.docs.find(
        (payrollDoc) => {
          const data =
            payrollDoc.data();

          return (
            payrollDoc.id ===
              normalizedPayrollId ||
            String(
              data.id || ""
            ) === normalizedPayrollId ||
            String(
              data.payrollId || ""
            ) === normalizedPayrollId
          );
        }
      );

    if (foundPayroll) {
      console.log(
        "✅ PAYROLL FOUND:",
        foundPayroll.id
      );

      return {
        id: foundPayroll.id,
        ...foundPayroll.data(),
      } as Payroll;
    }

    console.error(
      "❌ PAYROLL NOT FOUND:",
      {
        requestedPayrollId:
          normalizedPayrollId,

        totalPayrollDocuments:
          snapshot.size,

        availableDocumentIds:
          snapshot.docs.map(
            (item) => item.id
          ),
      }
    );

    return null;
  }
   catch (error) {
    console.error(
      "❌ FAILED TO GET PAYROLL BY ID:",
      {
        payrollId:
          normalizedPayrollId,
        error,
      }
    );

    throw error;
  }
}


/**
 * =========================================================
 * EMPLOYEE - GET OWN PAYROLLS
 * =========================================================
 * Employee can only query payroll records matching
 * their own companyId and business employeeId.
 */

export async function getEmployeePayrolls(
  companyId: string,
  employeeId: string,
  month?: number,
  year?: number
): Promise<Payroll[]> {
  const normalizedCompanyId = normalizeCompanyId(companyId);
  const normalizedEmployeeId = normalizeEmployeeId(employeeId);

  if (!normalizedCompanyId || !normalizedEmployeeId) {
    return [];
  }

  const constraints: any[] = [
    where("companyId", "==", normalizedCompanyId),
    where("employeeId", "==", normalizedEmployeeId),
  ];

  if (month) {
    constraints.push(where("month", "==", Number(month)));
  }

  if (year) {
    constraints.push(where("year", "==", Number(year)));
  }

  const legacyQuery = query(
    collection(db, PAYROLL_COLLECTION),
    ...constraints
  );

  const processingConstraints: any[] = [
    where("companyId", "==", normalizedCompanyId),
  ];

  if (month) {
    processingConstraints.push(
      where("month", "==", Number(month))
    );
  }

  if (year) {
    processingConstraints.push(
      where("year", "==", Number(year))
    );
  }

  const processingQuery = query(
    collection(db, "payrollProcessing"),
    ...processingConstraints
  );

  const [legacySnapshot, processingSnapshot] =
    await Promise.all([
      getDocs(legacyQuery),
      getDocs(processingQuery),
    ]);

  const legacyPayrolls = legacySnapshot.docs.map((payrollDoc) => {
    const data = payrollDoc.data();

    return {
      id: payrollDoc.id,
      ...data,
      companyId: normalizeCompanyId(data.companyId),
      employeeId: normalizeEmployeeId(data.employeeId),
      month: Number(data.month || 0),
      year: Number(data.year || 0),
      basicSalary: Number(data.basicSalary || 0),
      grossSalary: Number(data.grossSalary || 0),
      overtimeAmount: Number(data.overtimeAmount || 0),
      bonusAmount: Number(data.bonusAmount || 0),
      allowanceAmount: Number(data.allowanceAmount || 0),
      pfAmount: Number(data.pfAmount || 0),
      esiAmount: Number(data.esiAmount || 0),
      professionalTaxAmount: Number(
        data.professionalTaxAmount || 0
      ),
      tdsAmount: Number(data.tdsAmount || 0),
      loanAmount: Number(data.loanAmount || 0),
      otherDeductionAmount: Number(
        data.otherDeductionAmount || 0
      ),
      totalDeductions: Number(data.totalDeductions || 0),
      netSalary: Number(data.netSalary || 0),
      status:
        data.status === "Paid"
          ? "Paid"
          : data.status === "Processed"
            ? "Processed"
            : "Draft",
    } as Payroll;
  });

  const processingPayrolls: Payroll[] = [];

  processingSnapshot.docs.forEach((batchDoc) => {
    const batch = batchDoc.data();

    const employees = Array.isArray(batch.employees)
      ? batch.employees
      : [];

    employees.forEach((employee: any) => {
      const businessId = normalizeEmployeeId(employee?.employeeId);
      const internalId = normalizeEmployeeDocId(
        employee?.employeeDocId
      );

      if (
        businessId !== normalizedEmployeeId &&
        internalId !== normalizedEmployeeId
      ) {
        return;
      }

      processingPayrolls.push(
        normalizeProcessingPayroll(
          batchDoc.id,
          batch.companyId,
          {
            ...employee,
            month: employee.month || batch.month,
            year: employee.year || batch.year,
          }
        )
      );
    });
  });

  return mergePayrollRecords(
    legacyPayrolls,
    processingPayrolls
  );
}