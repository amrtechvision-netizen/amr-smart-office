import {
  collection,
  getCountFromServer,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export async function getDashboardStats() {
  const companies = await getCountFromServer(
    collection(db, "companies")
  );

  const employees = await getCountFromServer(
    collection(db, "employees")
  );

  const attendance = await getCountFromServer(
    collection(db, "attendance")
  );

  const admins = await getCountFromServer(
    collection(db, "employees")
  );

  return {
    companies: companies.data().count,
    employees: employees.data().count,
    attendance: attendance.data().count,
    admins: admins.data().count,
  };
}