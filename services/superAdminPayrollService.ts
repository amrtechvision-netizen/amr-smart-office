import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  Payroll,
} from "@/services/payrollService";

import {
  Company,
} from "@/types/company";

/**
 * =========================================================
 * TYPES
 * =========================================================
 */

export interface CompanyPayrollSummary {
  companyId: string;

  companyName: string;

  month: number;

  year: number;

  totalEmployees: number;

  processedEmployees: number;

  paidEmployees: number;

  pendingEmployees: number;

  totalGrossSalary: number;

  totalDeductions: number;

  totalNetSalary: number;

  totalPaidAmount: number;

  payrollStatus:
    | "Not Processed"
    | "Partially Processed"
    | "Processed"
    | "Paid";
}

export interface SuperAdminPayrollOverview {
  month: number;

  year: number;

  totalCompanies: number;

  companiesWithPayroll: number;

  totalEmployees: number;

  processedEmployees: number;

  paidEmployees: number;

  pendingEmployees: number;

  totalGrossSalary: number;

  totalDeductions: number;

  totalNetSalary: number;

  totalPaidAmount: number;
}

/**
 * =========================================================
 * NORMALIZE COMPANY ID
 * =========================================================
 */

function normalizeCompanyId(
  companyId: string
): string {
  return String(
    companyId || ""
  )
    .trim()
    .toUpperCase();
}

/**
 * =========================================================
 * GET ALL PAYROLLS FOR COMPANY + MONTH + YEAR
 * =========================================================
 */

export async function getCompanyPayrolls(
  companyId: string,
  month: number,
  year: number
): Promise<Payroll[]> {
  const normalizedCompanyId =
    normalizeCompanyId(companyId);

  if (!normalizedCompanyId || !month || !year) {
    return [];
  }

  // 1. Existing payrolls collection
  const legacyQuery = query(
    collection(db, "payrolls"),
    where("companyId", "==", normalizedCompanyId),
    where("month", "==", Number(month)),
    where("year", "==", Number(year))
  );

  // 2. Processed payroll batches
  const processingQuery = query(
    collection(db, "payrollProcessing"),
    where("companyId", "==", normalizedCompanyId),
    where("month", "==", Number(month)),
    where("year", "==", Number(year))
  );

  const [legacySnapshot, processingSnapshot] =
    await Promise.all([
      getDocs(legacyQuery),
      getDocs(processingQuery),
    ]);

  // 3. Normalize existing payroll records
  const legacyPayrolls: Payroll[] =
    legacySnapshot.docs.map((payrollDoc) => ({
      id: payrollDoc.id,
      ...payrollDoc.data(),
    } as Payroll));

  // 4. Convert processing batch employees into Payroll records
  const processingPayrolls: Payroll[] = [];

  processingSnapshot.docs.forEach((batchDoc) => {
    const batchData = batchDoc.data();

    const employees = Array.isArray(batchData.employees)
      ? batchData.employees
      : [];

    employees.forEach((employee: any) => {
      const employeeId = String(
        employee.employeeId || ""
      );

      const employeeDocId = String(
        employee.employeeDocId || ""
      );

      if (!employeeId && !employeeDocId) {
        return;
      }

      const grossSalary = Number(
        employee.grossSalary || 0
      );

      const lopDeduction = Number(
        employee.lopDeduction || 0
      );

      const overtimeAmount = Number(
        employee.overtimeAmount || 0
      );

      const grossPayable = Number(
        employee.grossPayable ??
          Math.max(0, grossSalary - lopDeduction) +
            overtimeAmount
      );

      const payroll = {
        ...employee,

        id: `processing:${batchDoc.id}:${
          employeeDocId || employeeId
        }`,

        companyId: normalizedCompanyId,

        employeeId,
        employeeDocId,

        month: Number(employee.month ?? batchData.month),
        year: Number(employee.year ?? batchData.year),

        grossSalary,
        totalDeductions: lopDeduction,

        netSalary: grossPayable,
        grossPayable,

        overtimeAmount,
        overtimeMinutes: Number(
          employee.overtimeMinutes || 0
        ),
        overtimeHours: Number(
          employee.overtimeHours || 0
        ),

        status: employee.status || batchData.status || "Processed",
      } as Payroll;

      processingPayrolls.push(payroll);
    });
  });

  // 5. Merge both collections.
  // Processing records take priority over legacy records.
  const payrollMap = new Map<string, Payroll>();

  legacyPayrolls.forEach((payroll) => {
    const key = [
      normalizeCompanyId(payroll.companyId || ""),
      payroll.employeeId,
      payroll.year,
      payroll.month,
    ].join("_");

    payrollMap.set(key, payroll);
  });

  processingPayrolls.forEach((payroll) => {
    const key = [
      normalizeCompanyId(payroll.companyId || ""),
      payroll.employeeId,
      payroll.year,
      payroll.month,
    ].join("_");

    payrollMap.set(key, payroll);
  });

  return Array.from(payrollMap.values());
}

/**
 * =========================================================
 * GET COMPANY PAYROLL SUMMARY
 * =========================================================
 */

export async function getCompanyPayrollSummary(
  company: Company,
  month: number,
  year: number
): Promise<CompanyPayrollSummary> {
  const companyId =
    normalizeCompanyId(
      company.companyId
    );

  /**
   * Get payroll records
   */

  const payrolls =
    await getCompanyPayrolls(
      companyId,
      month,
      year
    );

  /**
   * Total employees from company
   *
   * If employeeCount exists,
   * use it.
   */

  const totalEmployees =
    Number(
      company.employeeCount || 0
    );

  /**
   * Processed employees
   */

  const processedPayrolls =
    payrolls.filter(
      (payroll) =>
        payroll.status ===
          "Processed" ||
        payroll.status ===
          "Paid"
    );

  /**
   * Paid employees
   */

  const paidPayrolls =
    payrolls.filter(
      (payroll) =>
        payroll.status === "Paid"
    );

  /**
   * Processed count
   */

  const processedEmployees =
    processedPayrolls.length;

  /**
   * Paid count
   */

  const paidEmployees =
    paidPayrolls.length;

  /**
   * Pending employees
   */

  const pendingEmployees =
    Math.max(
      0,
      totalEmployees -
        processedEmployees
    );

  /**
   * Gross Salary
   */

  const totalGrossSalary =
    payrolls.reduce(
      (
        total,
        payroll
      ) =>
        total +
        Number(
          payroll.grossSalary || 0
        ),
      0
    );

  /**
   * Deductions
   */

  const totalDeductions =
    payrolls.reduce(
      (
        total,
        payroll
      ) =>
        total +
        Number(
          payroll.totalDeductions ||
            0
        ),
      0
    );

  /**
   * Net Salary
   */

  const totalNetSalary =
    payrolls.reduce(
      (
        total,
        payroll
      ) =>
        total +
        Number(
          payroll.netSalary || 0
        ),
      0
    );

  /**
   * Paid Amount
   */

  const totalPaidAmount =
    paidPayrolls.reduce(
      (
        total,
        payroll
      ) =>
        total +
        Number(
          payroll.netSalary || 0
        ),
      0
    );

  /**
   * Determine company payroll status
   */

  let payrollStatus:
    | "Not Processed"
    | "Partially Processed"
    | "Processed"
    | "Paid" =
    "Not Processed";

  if (
    totalEmployees > 0 &&
    paidEmployees === totalEmployees
  ) {
    payrollStatus = "Paid";
  } else if (
    totalEmployees > 0 &&
    processedEmployees === totalEmployees
  ) {
    payrollStatus = "Processed";
  } else if (
    processedEmployees > 0
  ) {
    payrollStatus =
      "Partially Processed";
  }

  return {
    companyId,

    companyName:
  company.companyName ||
  companyId,

    month,

    year,

    totalEmployees,

    processedEmployees,

    paidEmployees,

    pendingEmployees,

    totalGrossSalary,

    totalDeductions,

    totalNetSalary,

    totalPaidAmount,

    payrollStatus,
  };
}

/**
 * =========================================================
 * GET ALL COMPANIES PAYROLL SUMMARY
 * =========================================================
 */

export async function getAllCompaniesPayrollSummary(
  companies: Company[],
  month: number,
  year: number
): Promise<CompanyPayrollSummary[]> {
  if (
    !Array.isArray(
      companies
    )
  ) {
    return [];
  }

  const results =
    await Promise.all(
      companies.map(
        async (
          company
        ) => {
          try {
            return await getCompanyPayrollSummary(
              company,
              month,
              year
            );
          } catch (error) {
            console.error(
              "❌ COMPANY PAYROLL SUMMARY ERROR:",
              {
                companyId:
                  company.companyId,
                error,
              }
            );

            return {
              companyId:
                normalizeCompanyId(
                  company.companyId
                ),

              companyName:
  company.companyName ||
  company.companyId,

              month,

              year,

              totalEmployees:
                Number(
                  company.employeeCount ||
                    0
                ),

              processedEmployees: 0,

              paidEmployees: 0,

              pendingEmployees:
                Number(
                  company.employeeCount ||
                    0
                ),

              totalGrossSalary: 0,

              totalDeductions: 0,

              totalNetSalary: 0,

              totalPaidAmount: 0,

              payrollStatus:
                "Not Processed" as const,
            };
          }
        }
      )
    );

  return results;
}

/**
 * =========================================================
 * GET SUPER ADMIN PAYROLL OVERVIEW
 * =========================================================
 */

export function calculateSuperAdminPayrollOverview(
  summaries: CompanyPayrollSummary[],
  month: number,
  year: number
): SuperAdminPayrollOverview {
  const totalCompanies =
    summaries.length;

  const companiesWithPayroll =
    summaries.filter(
      (item) =>
        item.processedEmployees > 0
    ).length;

  const totalEmployees =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.totalEmployees || 0
        ),
      0
    );

  const processedEmployees =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.processedEmployees ||
            0
        ),
      0
    );

  const paidEmployees =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.paidEmployees || 0
        ),
      0
    );

  const pendingEmployees =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.pendingEmployees ||
            0
        ),
      0
    );

  const totalGrossSalary =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.totalGrossSalary ||
            0
        ),
      0
    );

  const totalDeductions =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.totalDeductions ||
            0
        ),
      0
    );

  const totalNetSalary =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.totalNetSalary ||
            0
        ),
      0
    );

  const totalPaidAmount =
    summaries.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.totalPaidAmount ||
            0
        ),
      0
    );

  return {
    month,

    year,

    totalCompanies,

    companiesWithPayroll,

    totalEmployees,

    processedEmployees,

    paidEmployees,

    pendingEmployees,

    totalGrossSalary,

    totalDeductions,

    totalNetSalary,

    totalPaidAmount,
  };
}

/**
 * =========================================================
 * GET SINGLE COMPANY PAYROLL OVERVIEW
 * =========================================================
 *
 * Super Admin kisi specific company ka
 * payroll dashboard open karne ke liye.
 */

export async function getSuperAdminCompanyPayroll(
  company: Company,
  month: number,
  year: number
) {
  const summary =
    await getCompanyPayrollSummary(
      company,
      month,
      year
    );

  const payrolls =
    await getCompanyPayrolls(
      company.companyId,
      month,
      year
    );

  return {
    summary,

    payrolls,
  };
}