/**
 * =========================================================
 * PAYROLL DEDUCTION
 * =========================================================
 */

export interface PayrollDeduction {
  /**
   * Unique deduction key
   *
   * Example:
   * PF
   * ESI
   * PROFESSIONAL_TAX
   * TDS
   * LOAN
   * OTHER
   */
  code: string;

  /**
   * Display name
   */
  name: string;

  /**
   * Whether company wants to use
   * this deduction.
   */
  enabled: boolean;

  /**
   * Amount or calculated amount
   */
  amount: number;

  /**
   * Optional percentage
   *
   * Example:
   * PF = 12
   */
  percentage?: number;
}

/**
 * =========================================================
 * EMPLOYEE SALARY STRUCTURE
 * =========================================================
 */

export interface EmployeeSalaryStructure {
  id?: string;

  /**
   * Company isolation
   */
  companyId: string;

  /**
   * Employee Firebase document ID
   */
  employeeId: string;

  /**
   * Employee information
   */
  employeeName: string;
  employeeCode?: string;

  /**
   * Effective salary year
   */
  year: number;

  /**
   * Monthly salary
   */
  basicSalary: number;

  /**
   * House Rent Allowance
   */
  hra: number;

  /**
   * Other allowances
   */
  otherAllowances: number;

  /**
   * Gross salary
   */
  grossSalary: number;

  /**
   * Company-specific deductions
   */
  deductions: PayrollDeduction[];

  /**
   * Total enabled deductions
   */
  totalDeduction: number;

  /**
   * Expected monthly net salary
   */
  netSalary: number;

  createdAt?: any;
  updatedAt?: any;
}

/**
 * =========================================================
 * PAYROLL STATUS
 * =========================================================
 */

export type PayrollStatus =
  | "Draft"
  | "Generated"
  | "Approved"
  | "Paid"
  | "Cancelled";

/**
 * =========================================================
 * MONTHLY PAYROLL
 * =========================================================
 */

export interface Payroll {
  id?: string;

  /**
   * Company isolation
   */
  companyId: string;

  /**
   * Employee Firebase document ID
   */
  employeeId: string;

  /**
   * Employee information
   */
  employeeName: string;
  employeeCode?: string;

  /**
   * Payroll period
   */
  month: number;
  year: number;

  /**
   * Attendance summary
   */
  totalWorkingDays: number;
  presentDays: number;
  absentDays: number;
  leaveDays: number;
  weeklyOffDays: number;
  holidayDays: number;

  /**
   * Salary
   */
  basicSalary: number;
  hra: number;
  otherAllowances: number;

  /**
   * Gross before deductions
   */
  grossSalary: number;

  /**
   * Applied deductions
   */
  deductions: PayrollDeduction[];

  /**
   * Total deductions
   */
  totalDeduction: number;

  /**
   * Final payable salary
   */
  netSalary: number;

  /**
   * Payroll status
   */
  status: PayrollStatus;

  /**
   * Optional payment information
   */
  paidAt?: any;
  paidBy?: string;
  paidByName?: string;

  createdAt?: any;
  updatedAt?: any;
}