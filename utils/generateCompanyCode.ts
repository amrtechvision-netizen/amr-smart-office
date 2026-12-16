import {
  collection,
  getDocs,
  orderBy,
  limit,
  query,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export async function generateCompanyCode() {
  const q = query(
    collection(db, "companies"),
    orderBy("companyCode", "desc"),
    limit(1)
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return "CMP0001";
  }

  const lastCode =
    snapshot.docs[0].data().companyCode;

  const number =
    parseInt(
      lastCode.replace("CMP", "")
    ) + 1;

  return `CMP${number
    .toString()
    .padStart(4, "0")}`;
}