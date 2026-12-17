import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { Company } from "@/types/company";

/**
 * =========================================================
 * GET COMPANY BY MANUAL COMPANY ID
 * =========================================================
 *
 * Example:
 *
 * Manual Company ID:
 * ZSN0001
 *
 * Firebase Document ID:
 * 5wcQ0gD9zYtVA7kN1RKN
 *
 * This function searches using:
 * companyId = ZSN0001
 */
export async function getCompanyByCompanyId(
  companyId: string
): Promise<Company | null> {
  if (!companyId) {
    return null;
  }

  const normalizedCompanyId = companyId
    .trim()
    .toUpperCase();

  const q = query(
    collection(db, "companies"),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    limit(1)
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  const companyDoc = snapshot.docs[0];

  return {
    id: companyDoc.id,
    ...companyDoc.data(),
  } as Company;
}

/**
 * =========================================================
 * CREATE COMPANY
 * =========================================================
 */
export async function createCompany(
  company: Company
) {
  const normalizedCompanyId =
    company.companyId
      ?.trim()
      .toUpperCase();

  if (!normalizedCompanyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  // Check duplicate Company ID
  const existingQuery = query(
    collection(db, "companies"),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    limit(1)
  );

  const existingSnapshot =
    await getDocs(existingQuery);

  if (!existingSnapshot.empty) {
    throw new Error(
      "Company ID already exists. Please use a different Company ID."
    );
  }

  // Generate unique Company Code
  const companyCode =
    `AMR-${normalizedCompanyId}`;

  // Check duplicate Company Code
  const codeQuery = query(
    collection(db, "companies"),
    where(
      "companyCode",
      "==",
      companyCode
    ),
    limit(1)
  );

  const codeSnapshot =
    await getDocs(codeQuery);

  if (!codeSnapshot.empty) {
    throw new Error(
      "Company Code already exists."
    );
  }

  // Create company
  return await addDoc(
    collection(db, "companies"),
    {
      ...company,

      companyId:
        normalizedCompanyId,

      companyCode,

      employeeCount: 0,

      status: "Active",

      createdAt:
        serverTimestamp(),
    }
  );
}

/**
 * =========================================================
 * GET SINGLE COMPANY
 * =========================================================
 *
 * IMPORTANT:
 *
 * This accepts manual Company ID.
 *
 * Example:
 *
 * /superadmin/companies/ZSN0001
 *
 * NOT:
 *
 * /superadmin/companies/5wcQ0gD9zYtVA7kN1RKN
 */
export async function getCompany(
  companyId: string
): Promise<Company | null> {
  if (!companyId) {
    return null;
  }

  const normalizedCompanyId =
    companyId
      .trim()
      .toUpperCase();

  const q = query(
    collection(db, "companies"),
    where(
      "companyId",
      "==",
      normalizedCompanyId
    ),
    limit(1)
  );

  const snapshot =
    await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  const companyDoc =
    snapshot.docs[0];

  return {
    id: companyDoc.id,
    ...companyDoc.data(),
  } as Company;
}

/**
 * =========================================================
 * UPDATE COMPANY
 * =========================================================
 */
export async function updateCompany(
  id: string,
  data: Partial<Company>
) {
  await updateDoc(
    doc(db, "companies", id),
    data
  );
}

/**
 * =========================================================
 * DELETE COMPANY
 * =========================================================
 */
export async function deleteCompany(
  id: string
) {
  await deleteDoc(
    doc(db, "companies", id)
  );
}

/**
 * =========================================================
 * GET RECENT COMPANIES
 * =========================================================
 */
export async function getRecentCompanies(): Promise<
  Company[]
> {
  const q = query(
    collection(db, "companies"),
    orderBy(
      "createdAt",
      "desc"
    ),
    limit(5)
  );

  const snapshot =
    await getDocs(q);

  return snapshot.docs.map(
    (companyDoc) => ({
      id: companyDoc.id,
      ...companyDoc.data(),
    })
  ) as Company[];
}
/**
 * =========================================================
 * GET ALL COMPANIES
 * =========================================================
 */
export async function getCompanies(): Promise<Company[]> {
  const snapshot = await getDocs(
    collection(db, "companies")
  );

  return snapshot.docs.map((companyDoc) => ({
    id: companyDoc.id,
    ...companyDoc.data(),
  })) as Company[];
}