import {
  addDoc,
  collection,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { Company } from "@/types/company";
import { generateCompanyCode } from "@/utils/generateCompanyCode";

export async function createCompany(
  company: Company
) {
  const companyCode = await generateCompanyCode();

  return await addDoc(
    collection(db, "companies"),
    {
      ...company,
      companyCode,
      employeeCount: 0,
      status: "Active",
      createdAt: serverTimestamp(),
    }
  );
}

export async function getCompanies() {
  const q = query(
    collection(db, "companies"),
    orderBy("companyName")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Company[];
}

export async function updateCompany(
  id: string,
  data: Partial<Company>
) {
  await updateDoc(
    doc(db, "companies", id),
    data
  );
}

export async function deleteCompany(
  id: string
) {
  await deleteDoc(
    doc(db, "companies", id)
  );
}