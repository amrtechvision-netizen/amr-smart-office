import {
  getDoc,
  addDoc,
  collection,
  serverTimestamp,
  getDocs,
  query,
  where,
  deleteDoc,
  doc,
  updateDoc,
  limit,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { CompanyAdmin } from "@/types/admin";
import { generateAdminId } from "./employeeService";

/*
=========================================================
GET COMPANY ADMINS
=========================================================

URL:

/superadmin/companies/ZSN0001/admins

ZSN0001 = Manual Company ID

Firebase document ID is NOT used here.
*/
export async function getCompanyAdmins(
  companyId: string
) {
  if (!companyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  const normalizedCompanyId =
    companyId.trim().toUpperCase();

  /*
  =========================================================
  Verify Company Exists
  =========================================================
  */

  const companyQuery = query(
    collection(db, "companies"),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    limit(1)
  );

  const companySnapshot =
    await getDocs(companyQuery);

  if (companySnapshot.empty) {
    throw new Error(
      `Company not found: ${normalizedCompanyId}`
    );
  }

  /*
  =========================================================
  Get Only Admins Of This Company
  =========================================================
  */

  const adminQuery = query(
    collection(db, "employees"),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    where(
      "role",
      "==",
      "admin"
    )
  );

  const adminSnapshot =
    await getDocs(adminQuery);

  return adminSnapshot.docs.map(
    (adminDoc) => ({
      id: adminDoc.id,
      ...adminDoc.data(),
    })
  );
}


/*
=========================================================
CREATE COMPANY ADMIN
=========================================================
*/

export async function createCompanyAdmin(
  admin: Omit<
    CompanyAdmin,
    | "employeeId"
    | "role"
    | "status"
    | "createdAt"
    | "companyCode"
  > & {
    password: string;
  }
) {
  /*
  =========================================================
  VALIDATE COMPANY ID
  =========================================================
  */

  if (!admin.companyId) {
    throw new Error("Company ID is required");
  }

  const normalizedCompanyId =
    admin.companyId.trim().toUpperCase();

  /*
  =========================================================
  GET COMPANY DETAILS
  =========================================================
  */

  const companyQuery = query(
    collection(db, "companies"),
    where("companyId", "==", normalizedCompanyId),
    limit(1)
  );

  const companySnapshot =
    await getDocs(companyQuery);

  if (companySnapshot.empty) {
    throw new Error(
      `Company not found: ${normalizedCompanyId}`
    );
  }

  const companyData =
    companySnapshot.docs[0].data();

  const companyCode =
    typeof companyData.companyCode === "string"
      ? companyData.companyCode.trim()
      : "";

  if (!companyCode) {
    throw new Error(
      "Company Code is missing in company record"
    );
  }

  /*
  =========================================================
  CREATE FIREBASE AUTH USER
  =========================================================
  */

  const response = await fetch(
    "/api/admin/create-user",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        name: admin.name,
        email: admin.email,
        password: admin.password,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message ||
        "Failed to create admin account"
    );
  }

  /*
  =========================================================
  GENERATE ADMIN ID
  =========================================================
  */

  const employeeId = await generateAdminId(
    normalizedCompanyId
  );

  /*
  =========================================================
  CREATE ADMIN EMPLOYEE DOCUMENT
  =========================================================
  */

  const docRef = await addDoc(
    collection(db, "employees"),
    {
      uid: result.uid,

      employeeId,

      companyId: normalizedCompanyId,

      companyCode,

      name: admin.name,

      email: admin.email,

      phone: admin.phone || "",

      role: "admin",

      status: "Active",

      photo: "",

      createdAt: serverTimestamp(),
    }
  );

  return {
    uid: result.uid,

    docId: docRef.id,

    employeeId,

    companyId: normalizedCompanyId,

    companyCode,
  };
}


/*
=========================================================
UPDATE COMPANY ADMIN
=========================================================
*/

export async function updateCompanyAdmin(
  id: string,
  data: Partial<CompanyAdmin>
) {
  if (!id) {
    throw new Error(
      "Admin ID is required"
    );
  }

  await updateDoc(
    doc(
      db,
      "employees",
      id
    ),
    data
  );
}


/*
=========================================================
DELETE COMPANY ADMIN
=========================================================
*/

export async function deleteCompanyAdmin(
  id: string
) {
  if (!id) {
    throw new Error(
      "Admin ID is required"
    );
  }

  await deleteDoc(
    doc(
      db,
      "employees",
      id
    )
  );
}


/*
=========================================================
GET COMPANY ADMIN BY FIRESTORE DOCUMENT ID
=========================================================
*/

export async function getCompanyAdminById(
  adminId: string
): Promise<CompanyAdmin | null> {

  if (!adminId) {
    return null;
  }

  const snap = await getDoc(
    doc(
      db,
      "employees",
      adminId
    )
  );

  if (!snap.exists()) {
    return null;
  }

  const data = snap.data();

  /*
  Extra safety:
  This function should return
  only an admin.
  */

  if (data.role !== "admin") {
    return null;
  }

  return {
    id: snap.id,
    ...data,
  } as CompanyAdmin;
}