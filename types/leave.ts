/**
 * =========================================================
 * LEAVE TYPES
 * =========================================================
 */

export type LeaveTypeStatus =
  | "Active"
  | "Inactive";

export interface LeaveType {
  id?: string;

  /**
   * Company isolation
   */
  companyId: string;

  /**
   * Example:
   * Casual Leave
   * Sick Leave
   * Earned Leave
   */
  name: string;

  /**
   * Example:
   * CL
   * SL
   * EL
   */
  code: string;

  /**
   * Number of leaves allocated
   * per year
   */
  days: number;

  /**
   * Can unused leaves move
   * to next year?
   */
  carryForward: boolean;

  status: LeaveTypeStatus;

  createdAt?: any;

  updatedAt?: any;
}

/**
 * =========================================================
 * LEAVE REQUEST
 * =========================================================
 */

export type LeaveRequestStatus =
  | "Pending"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export interface LeaveRequest {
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
   * Employee information stored
   * for easier display/history
   */
  employeeName: string;
  employeeCode?: string;

  /**
   * Leave type Firebase document ID
   */
  leaveTypeId: string;

  /**
   * Leave type information
   */
  leaveTypeName: string;
  leaveTypeCode: string;

  /**
   * Leave period
   *
   * YYYY-MM-DD
   */
  startDate: string;
  endDate: string;

  /**
   * Total leave days
   */
  totalDays: number;

  /**
   * Employee reason
   */
  reason: string;

  /**
   * Current request status
   */
  status: LeaveRequestStatus;

  /**
   * Admin approval/rejection
   */
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: any;

  rejectedBy?: string;
  rejectedByName?: string;
  rejectedAt?: any;

  /**
   * Optional admin comment
   */
  adminComment?: string;

  /**
   * Request creation
   */
  appliedAt?: any;

  createdAt?: any;
  updatedAt?: any;
}

/**
 * =========================================================
 * LEAVE BALANCE
 * =========================================================
 */

export interface LeaveBalance {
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
   * Leave type Firebase document ID
   */
  leaveTypeId: string;

  /**
   * Leave type information
   */
  leaveTypeName: string;
  leaveTypeCode: string;

  /**
   * Leave allocation
   */
  allocatedDays: number;

  /**
   * Used leaves
   */
  usedDays: number;

  /**
   * Remaining leaves
   */
  remainingDays: number;

  /**
   * Year of balance
   *
   * Example:
   * 2026
   */
  year: number;

  createdAt?: any;
  updatedAt?: any;
}