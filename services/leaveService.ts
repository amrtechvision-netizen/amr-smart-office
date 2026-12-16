import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  LeaveBalance,
  LeaveRequest,
  LeaveRequestStatus,
  LeaveType,
} from "@/types/leave";

/**
 * =========================================================
 * COLLECTION NAMES
 * =========================================================
 */

const LEAVE_TYPES_COLLECTION =
  "leaveTypes";

const LEAVE_REQUESTS_COLLECTION =
  "leaveRequests";

const LEAVE_BALANCES_COLLECTION =
  "leaveBalances";

/**
 * =========================================================
 * NORMALIZE COMPANY ID
 * =========================================================
 */

function normalizeCompanyId(
  companyId: string
) {
  return companyId
    .trim()
    .toUpperCase();
}

/**
 * =========================================================
 * CREATE LEAVE TYPE
 * =========================================================
 */

export async function createLeaveType(
  leaveType: LeaveType
) {
  const companyId =
    normalizeCompanyId(
      leaveType.companyId
    );

  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!leaveType.name.trim()) {
    throw new Error(
      "Leave type name is required."
    );
  }

  if (!leaveType.code.trim()) {
    throw new Error(
      "Leave type code is required."
    );
  }

  if (
    !Number.isFinite(
      leaveType.days
    ) ||
    leaveType.days < 0
  ) {
    throw new Error(
      "Leave days must be a valid number."
    );
  }

  /**
   * Normalize code
   */

  const code =
    leaveType.code
      .trim()
      .toUpperCase();

  /**
   * Check duplicate leave type
   * inside same company.
   */

  const duplicateQuery =
    query(
      collection(
        db,
        LEAVE_TYPES_COLLECTION
      ),
      where(
        "companyId",
        "==",
        companyId
      ),
      where(
        "code",
        "==",
        code
      ),
      limit(1)
    );

  const duplicateSnapshot =
    await getDocs(
      duplicateQuery
    );

  if (
    !duplicateSnapshot.empty
  ) {
    throw new Error(
      "Leave type code already exists for this company."
    );
  }

  /**
   * Create
   */

  return await addDoc(
    collection(
      db,
      LEAVE_TYPES_COLLECTION
    ),
    {
      companyId,

      name:
        leaveType.name.trim(),

      code,

      days: Number(
        leaveType.days
      ),

      carryForward:
        Boolean(
          leaveType.carryForward
        ),

      status:
        leaveType.status ||
        "Active",

      createdAt:
        serverTimestamp(),

      updatedAt:
        serverTimestamp(),
    }
  );
}

/**
 * =========================================================
 * GET LEAVE TYPES
 * =========================================================
 */

export async function getLeaveTypes(
  companyId: string
): Promise<LeaveType[]> {
  const normalizedCompanyId =
    normalizeCompanyId(
      companyId
    );

  if (!normalizedCompanyId) {
    return [];
  }

  const q = query(
    collection(
      db,
      LEAVE_TYPES_COLLECTION
    ),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    orderBy(
      "createdAt",
      "desc"
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (leaveTypeDoc) => ({
      id: leaveTypeDoc.id,
      ...leaveTypeDoc.data(),
    })
  ) as LeaveType[];
}

/**
 * =========================================================
 * GET SINGLE LEAVE TYPE
 * =========================================================
 */

export async function getLeaveType(
  id: string
): Promise<LeaveType | null> {
  if (!id) {
    return null;
  }

  const snapshot =
    await getDoc(
      doc(
        db,
        LEAVE_TYPES_COLLECTION,
        id
      )
    );

  if (!snapshot.exists()) {
    return null;
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  } as LeaveType;
}

/**
 * =========================================================
 * UPDATE LEAVE TYPE
 * =========================================================
 */

export async function updateLeaveType(
  id: string,
  data: Partial<LeaveType>
) {
  if (!id) {
    throw new Error(
      "Leave type ID is required."
    );
  }

  const updateData: any = {
    updatedAt:
      serverTimestamp(),
  };

  if (
    data.name !== undefined
  ) {
    updateData.name =
      data.name.trim();
  }

  if (
    data.code !== undefined
  ) {
    updateData.code =
      data.code
        .trim()
        .toUpperCase();
  }

  if (
    data.days !== undefined
  ) {
    updateData.days =
      Number(data.days);
  }

  if (
    data.carryForward !==
    undefined
  ) {
    updateData.carryForward =
      Boolean(
        data.carryForward
      );
  }

  if (
    data.status !== undefined
  ) {
    updateData.status =
      data.status;
  }

  /**
   * Company ID is intentionally
   * NOT changed here.
   */

  await updateDoc(
    doc(
      db,
      LEAVE_TYPES_COLLECTION,
      id
    ),
    updateData
  );
}

/**
 * =========================================================
 * CREATE LEAVE REQUEST
 * =========================================================
 */

export async function createLeaveRequest(
  leaveRequest: LeaveRequest
) {
  const companyId =
    normalizeCompanyId(
      leaveRequest.companyId
    );

  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (
    !leaveRequest.employeeId
  ) {
    throw new Error(
      "Employee ID is required."
    );
  }

  if (
    !leaveRequest.leaveTypeId
  ) {
    throw new Error(
      "Leave type is required."
    );
  }

  if (
    !leaveRequest.startDate ||
    !leaveRequest.endDate
  ) {
    throw new Error(
      "Leave dates are required."
    );
  }

  if (
    !Number.isFinite(
      leaveRequest.totalDays
    ) ||
    leaveRequest.totalDays <= 0
  ) {
    throw new Error(
      "Total leave days must be greater than zero."
    );
  }

  return await addDoc(
    collection(
      db,
      LEAVE_REQUESTS_COLLECTION
    ),
    {
      companyId,

      employeeId:
        leaveRequest.employeeId,

      employeeName:
        leaveRequest.employeeName,

      employeeCode:
        leaveRequest.employeeCode ||
        "",

      leaveTypeId:
        leaveRequest.leaveTypeId,

      leaveTypeName:
        leaveRequest.leaveTypeName,

      leaveTypeCode:
        leaveRequest.leaveTypeCode,

      startDate:
        leaveRequest.startDate,

      endDate:
        leaveRequest.endDate,

      totalDays:
        Number(
          leaveRequest.totalDays
        ),

      reason:
        leaveRequest.reason.trim(),

      status: "Pending",

      adminComment: "",

      appliedAt:
        serverTimestamp(),

      createdAt:
        serverTimestamp(),

      updatedAt:
        serverTimestamp(),
    }
  );
}

/**
 * =========================================================
 * GET COMPANY LEAVE REQUESTS
 * =========================================================
 */

export async function getLeaveRequests(
  companyId: string
): Promise<LeaveRequest[]> {
  const normalizedCompanyId =
    normalizeCompanyId(
      companyId
    );

  if (!normalizedCompanyId) {
    return [];
  }

  const q = query(
    collection(
      db,
      LEAVE_REQUESTS_COLLECTION
    ),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    orderBy(
      "appliedAt",
      "desc"
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (leaveRequestDoc) => ({
      id:
        leaveRequestDoc.id,

      ...leaveRequestDoc.data(),
    })
  ) as LeaveRequest[];
}

/**
 * =========================================================
 * GET EMPLOYEE LEAVE REQUESTS
 * =========================================================
 */

export async function getEmployeeLeaveRequests(
  companyId: string,
  employeeId: string
): Promise<LeaveRequest[]> {
  const normalizedCompanyId =
    normalizeCompanyId(
      companyId
    );

  if (
    !normalizedCompanyId ||
    !employeeId
  ) {
    return [];
  }

  const q = query(
    collection(
      db,
      LEAVE_REQUESTS_COLLECTION
    ),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    where(
      "employeeId",
      "==",
      employeeId
    ),
    orderBy(
      "appliedAt",
      "desc"
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (leaveRequestDoc) => ({
      id:
        leaveRequestDoc.id,

      ...leaveRequestDoc.data(),
    })
  ) as LeaveRequest[];
}

/**
 * =========================================================
 * UPDATE LEAVE REQUEST STATUS
 * =========================================================
 */

export async function updateLeaveRequestStatus(
  id: string,
  status: LeaveRequestStatus,
  adminData?: {
    adminId?: string;
    adminName?: string;
    comment?: string;
  }
) {
  if (!id) {
    throw new Error(
      "Leave request ID is required."
    );
  }

  const updateData: any = {
    status,

    adminComment:
      adminData?.comment?.trim() ||
      "",

    updatedAt:
      serverTimestamp(),
  };

  if (status === "Approved") {
    updateData.approvedBy =
      adminData?.adminId || "";

    updateData.approvedByName =
      adminData?.adminName || "";

    updateData.approvedAt =
      serverTimestamp();
  }

  if (status === "Rejected") {
    updateData.rejectedBy =
      adminData?.adminId || "";

    updateData.rejectedByName =
      adminData?.adminName || "";

    updateData.rejectedAt =
      serverTimestamp();
  }

  await updateDoc(
    doc(
      db,
      LEAVE_REQUESTS_COLLECTION,
      id
    ),
    updateData
  );
}

/**
 * =========================================================
 * CREATE LEAVE BALANCE
 * =========================================================
 */

export async function createLeaveBalance(
  balance: LeaveBalance
) {
  const companyId =
    normalizeCompanyId(
      balance.companyId
    );

  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  return await addDoc(
    collection(
      db,
      LEAVE_BALANCES_COLLECTION
    ),
    {
      companyId,

      employeeId:
        balance.employeeId,

      leaveTypeId:
        balance.leaveTypeId,

      leaveTypeName:
        balance.leaveTypeName,

      leaveTypeCode:
        balance.leaveTypeCode,

      allocatedDays:
        Number(
          balance.allocatedDays
        ),

      usedDays:
        Number(
          balance.usedDays || 0
        ),

      remainingDays:
        Number(
          balance.remainingDays
        ),

      year:
        Number(balance.year),

      createdAt:
        serverTimestamp(),

      updatedAt:
        serverTimestamp(),
    }
  );
}

/**
 * =========================================================
 * GET EMPLOYEE LEAVE BALANCES
 * =========================================================
 */

export async function getEmployeeLeaveBalances(
  companyId: string,
  employeeId: string,
  year: number
): Promise<LeaveBalance[]> {
  const normalizedCompanyId =
    normalizeCompanyId(
      companyId
    );

  if (
    !normalizedCompanyId ||
    !employeeId
  ) {
    return [];
  }

  const q = query(
    collection(
      db,
      LEAVE_BALANCES_COLLECTION
    ),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    where(
      "employeeId",
      "==",
      employeeId
    ),
    where(
      "year",
      "==",
      year
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (balanceDoc) => ({
      id: balanceDoc.id,
      ...balanceDoc.data(),
    })
  ) as LeaveBalance[];
}
/**
 * =========================================================
 * GET SINGLE EMPLOYEE LEAVE BALANCE
 * =========================================================
 */
export async function getEmployeeLeaveBalance(
  companyId: string,
  employeeId: string,
  leaveTypeId: string,
  year: number
): Promise<LeaveBalance | null> {
  const normalizedCompanyId =
    normalizeCompanyId(companyId);

  if (
    !normalizedCompanyId ||
    !employeeId ||
    !leaveTypeId ||
    !year
  ) {
    return null;
  }

  const q = query(
    collection(
      db,
      LEAVE_BALANCES_COLLECTION
    ),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    where(
      "employeeId",
      "==",
      employeeId
    ),
    where(
      "leaveTypeId",
      "==",
      leaveTypeId
    ),
    where(
      "year",
      "==",
      year
    ),
    limit(1)
  );

  const snapshot =
    await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  const balanceDoc =
    snapshot.docs[0];

  return {
    id: balanceDoc.id,
    ...balanceDoc.data(),
  } as LeaveBalance;
}

/**
 * =========================================================
 * CREATE OR UPDATE EMPLOYEE LEAVE BALANCE
 * =========================================================
 *
 * One employee + one leave type + one year
 * = one balance record.
 *
 * Admin can allocate/update the balance.
 */
export async function saveEmployeeLeaveBalance(
  balance: LeaveBalance
) {
  const companyId =
    normalizeCompanyId(
      balance.companyId
    );

  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!balance.employeeId) {
    throw new Error(
      "Employee ID is required."
    );
  }

  if (!balance.leaveTypeId) {
    throw new Error(
      "Leave type is required."
    );
  }

  if (
    !Number.isFinite(
      balance.allocatedDays
    ) ||
    balance.allocatedDays < 0
  ) {
    throw new Error(
      "Allocated leave days must be a valid number."
    );
  }

  if (
    !Number.isInteger(
      balance.year
    )
  ) {
    throw new Error(
      "Valid year is required."
    );
  }

  /**
   * Check whether balance already exists.
   */
  const existing =
    await getEmployeeLeaveBalance(
      companyId,
      balance.employeeId,
      balance.leaveTypeId,
      balance.year
    );

  /**
   * Existing used days must never be
   * overwritten by admin allocation.
   */
  const usedDays =
    existing?.usedDays ?? 0;

  const allocatedDays =
    Number(
      balance.allocatedDays
    );

  if (
    allocatedDays < usedDays
  ) {
    throw new Error(
      `Allocated days cannot be less than used days (${usedDays}).`
    );
  }

  const remainingDays =
    allocatedDays -
    usedDays;

  /**
   * UPDATE EXISTING BALANCE
   */
  if (existing?.id) {
    await updateDoc(
      doc(
        db,
        LEAVE_BALANCES_COLLECTION,
        existing.id
      ),
      {
        companyId,

        employeeId:
          balance.employeeId,

        leaveTypeId:
          balance.leaveTypeId,

        leaveTypeName:
          balance.leaveTypeName,

        leaveTypeCode:
          balance.leaveTypeCode,

        allocatedDays,

        usedDays,

        remainingDays,

        year:
          Number(balance.year),

        updatedAt:
          serverTimestamp(),
      }
    );

    return {
      id: existing.id,
      updated: true,
    };
  }

  /**
   * CREATE NEW BALANCE
   */
  const balanceRef =
    await addDoc(
      collection(
        db,
        LEAVE_BALANCES_COLLECTION
      ),
      {
        companyId,

        employeeId:
          balance.employeeId,

        leaveTypeId:
          balance.leaveTypeId,

        leaveTypeName:
          balance.leaveTypeName,

        leaveTypeCode:
          balance.leaveTypeCode,

        allocatedDays,

        usedDays: 0,

        remainingDays:
          allocatedDays,

        year:
          Number(balance.year),

        createdAt:
          serverTimestamp(),

        updatedAt:
          serverTimestamp(),
      }
    );

  return {
    id: balanceRef.id,
    updated: false,
  };
}
/**
 * =========================================================
 * GET ALL LEAVE TYPES
 * =========================================================
 *
 * Super Admin ke liye.
 *
 * All companies ke leave types.
 */
export async function getAllLeaveTypes(): Promise<
  LeaveType[]
> {
  const q = query(
    collection(
      db,
      LEAVE_TYPES_COLLECTION
    ),
    orderBy(
      "createdAt",
      "desc"
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (leaveTypeDoc) => ({
      id: leaveTypeDoc.id,
      ...leaveTypeDoc.data(),
    })
  ) as LeaveType[];
}

/**
 * =========================================================
 * GET ALL LEAVE REQUESTS
 * =========================================================
 *
 * Super Admin ke liye.
 *
 * All companies ke leave requests.
 */
export async function getAllLeaveRequests(): Promise<
  LeaveRequest[]
> {
  const q = query(
    collection(
      db,
      LEAVE_REQUESTS_COLLECTION
    ),
    orderBy(
      "appliedAt",
      "desc"
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (leaveRequestDoc) => ({
      id:
        leaveRequestDoc.id,

      ...leaveRequestDoc.data(),
    })
  ) as LeaveRequest[];
}

/**
 * =========================================================
 * GET ALL LEAVE BALANCES
 * =========================================================
 *
 * Super Admin ke liye.
 *
 * All companies ke employee
 * leave balances.
 */
export async function getAllLeaveBalances(
  year: number
): Promise<LeaveBalance[]> {
  if (!Number.isInteger(year)) {
    return [];
  }

  const q = query(
    collection(
      db,
      LEAVE_BALANCES_COLLECTION
    ),
    where(
      "year",
      "==",
      year
    )
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (balanceDoc) => ({
      id: balanceDoc.id,
      ...balanceDoc.data(),
    })
  ) as LeaveBalance[];
}