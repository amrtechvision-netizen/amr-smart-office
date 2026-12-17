import {
  collection,
  getCountFromServer,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export async function getDashboardStats() {
  // Indian timezone today's date
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [
    companies,
    employees,
    admins,
    todayAttendance,
  ] = await Promise.all([
    getCountFromServer(
      collection(db, "companies")
    ),

    getCountFromServer(
  query(
    collection(db, "employees"),
    where("role", "==", "employee")
  )
),

   getCountFromServer(
  query(
    collection(db, "employees"),
    where("role", "==", "admin")
  )
),

    getDocs(
      query(
        collection(db, "attendance"),
        where("date", "==", today)
      )
    ),
  ]);

  // Count each employee only once
  const uniqueEmployees = new Set<string>();

  todayAttendance.docs.forEach((attendanceDoc) => {
    const data = attendanceDoc.data();

    // UID is preferred; employeeId is fallback
    const employeeKey = data.uid || data.employeeId;

    if (employeeKey) {
      uniqueEmployees.add(String(employeeKey));
    }
  });

  return {
    companies: companies.data().count,
    employees: employees.data().count,
    admins: admins.data().count,
    attendance: uniqueEmployees.size,
  };
}