import {
  collection,
  getDocs,
  getDoc,
  doc,
  limit,
  query,
  where,
  addDoc,
  updateDoc,
  serverTimestamp,
  deleteDoc,
  arrayUnion,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { Employee } from "@/types/employee";

/**
 * =========================================================
 * GENERATE EMPLOYEE / ADMIN ID
 * =========================================================
 *
 * Employee:
 * EMP0001
 * EMP0002
 * EMP0003
 *
 * Admin:
 * ADMIN0001
 * ADMIN0002
 * ADMIN0003
 *
 * Company ID remains separate:
 * ZSN0001
 */
export async function generateEmployeeId(
  companyId: string,
  role: "employee" | "admin" = "employee"
): Promise<string> {
  if (!companyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  const normalizedCompanyId =
    companyId.trim().toUpperCase();

  if (!normalizedCompanyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  const prefix =
    role === "admin"
      ? "ADMIN"
      : "EMP";

  const q = query(
    collection(db, "employees"),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    where(
      "role",
      "==",
      role
    )
  );

  const snapshot =
    await getDocs(q);

  let highestNumber = 0;

  snapshot.docs.forEach(
    (employeeDoc) => {
      const data =
        employeeDoc.data();

      const existingEmployeeId =
        data.employeeId;

      if (
        typeof existingEmployeeId !==
        "string"
      ) {
        return;
      }

      const normalizedEmployeeId =
        existingEmployeeId
          .trim()
          .toUpperCase();

      if (
        !normalizedEmployeeId.startsWith(
          prefix
        )
      ) {
        return;
      }

      const numberPart =
        normalizedEmployeeId.substring(
          prefix.length
        );

      const number =
        Number(numberPart);

      if (
        Number.isInteger(number) &&
        number > highestNumber
      ) {
        highestNumber = number;
      }
    }
  );

  const nextNumber =
    highestNumber + 1;

  return `${prefix}${String(
    nextNumber
  ).padStart(4, "0")}`;
}

/**
 * =========================================================
 * GENERATE ADMIN ID
 * =========================================================
 *
 * Kept as a separate helper so the admin
 * creation service can clearly call:
 *
 * generateAdminId("ZSN0001")
 *
 * Result:
 * ADMIN0001
 */
export async function generateAdminId(
  companyId: string
): Promise<string> {
  return generateEmployeeId(
    companyId,
    "admin"
  );
}

/**
 * =========================================================
 * GET EMPLOYEE BY UID
 * =========================================================
 */
export async function getEmployeeByUid(
  uid: string
): Promise<(Employee & { id: string }) | null> {
  if (!uid) {
    return null;
  }

  const q = query(
    collection(db, "employees"),
    where("uid", "==", uid),
    limit(1)
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  return {
    id: snapshot.docs[0].id,
    ...snapshot.docs[0].data(),
  } as Employee & { id: string };
}
/**
 * =========================================================
 * GET EMPLOYEES BY COMPANY
 * =========================================================
 */
export async function getEmployeesByCompany(
  companyId: string
): Promise<Employee[]> {
  if (!companyId) {
    return [];
  }

  const normalizedCompanyId = companyId
    .trim()
    .toUpperCase();

  const q = query(
    collection(db, "employees"),
    where("companyId", "==", normalizedCompanyId),
    where("role", "==", "employee")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((employeeDoc) => ({
    id: employeeDoc.id,
    ...employeeDoc.data(),
  })) as Employee[];
}
/**
 * =========================================================
 * GET ALL EMPLOYEES
 * =========================================================
 *
 * Super Admin ke liye.
 *
 * IMPORTANT:
 * - All companies ke employees
 * - role == "employee"
 * - Company Admins nahi aayenge
 */
export async function getAllEmployees(): Promise<Employee[]> {
  const q = query(
    collection(db, "employees"),
    where("role", "==", "employee")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((employeeDoc) => ({
    id: employeeDoc.id,
    ...employeeDoc.data(),
  })) as Employee[];
}

/**
 * =========================================================
 * GET EMPLOYEE BY FIRESTORE DOCUMENT ID
 * =========================================================
 */
export async function getEmployeeById(
  employeeId: string
) {
  if (!employeeId) {
    return null;
  }

  const snap = await getDoc(
    doc(
      db,
      "employees",
      employeeId
    )
  );

  if (!snap.exists()) {
    return null;
  }

  return {
    id: snap.id,
    ...snap.data(),
  } as Employee;
}

/**
 * =========================================================
 * UPDATE EMPLOYEE
 * =========================================================
 */
export async function updateEmployee(
  employeeId: string,
  data: Partial<Employee>
) {
  if (!employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  await updateDoc(
    doc(
      db,
      "employees",
      employeeId
    ),
    data
  );
}

/**
 * =========================================================
 * DELETE EMPLOYEE
 * =========================================================
 */
export async function deleteEmployee(
  employeeId: string
) {
  if (!employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  await deleteDoc(
    doc(
      db,
      "employees",
      employeeId
    )
  );
}

/**
 * =========================================================
 * CREATE EMPLOYEE
 * =========================================================
 */
export async function createEmployee(
  employee: Employee
) {
  if (!employee.companyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  if (!employee.employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  const normalizedCompanyId =
    employee.companyId
      .trim()
      .toUpperCase();

  const normalizedEmployeeId =
    employee.employeeId
      .trim()
      .toUpperCase();

  return await addDoc(
    collection(db, "employees"),
    {
      ...employee,

      companyId:
        normalizedCompanyId,

      employeeId:
        normalizedEmployeeId,

      /**
       * IMPORTANT
       * Normal employee creation always
       * creates role = employee.
       */
      role: "employee",

      createdAt:
        serverTimestamp(),
    }
  );
}
export async function loadEmployees(
  companyId: string
): Promise<Employee[]> {
  if (!companyId) {
    return [];
  }

  return await getEmployeesByCompany(companyId);
}

/**
 * =========================================================
 * SAVE EMPLOYEE FCM TOKEN
 * =========================================================
 */
export async function saveEmployeeFcmToken(
  uid: string,
  token: string
): Promise<void> {
  if (!uid || !token) {
    throw new Error(
      "Employee UID and FCM token are required"
    );
  }

  const employee = await getEmployeeByUid(uid);

  if (!employee?.id) {
    throw new Error(
      "Employee record not found"
    );
  }

  if (employee.role !== "employee") {
    throw new Error(
      "FCM token can only be registered for employees"
    );
  }

  await updateDoc(
    doc(db, "employees", employee.id),
    {
      fcmTokens: arrayUnion(token),
      fcmTokenUpdatedAt: serverTimestamp(),
    }
  );
}