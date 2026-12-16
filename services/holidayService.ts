import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export interface Holiday {
  id?: string;
  companyId: string;
  name: string;
  date: string;
  type: "National" | "Company" | "Optional";
  status: "Active" | "Inactive";
  createdAt?: any;
  updatedAt?: any;
}

/* =========================================================
   GET ALL COMPANY HOLIDAYS
========================================================= */

export async function getCompanyHolidays(
  companyId: string
): Promise<Holiday[]> {
  if (!companyId) {
    throw new Error("Company ID is required");
  }

  const q = query(
    collection(db, "holidays"),
    where("companyId", "==", companyId)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((item) => {
    const data = item.data();

    return {
      id: item.id,

      companyId:
        data.companyId || companyId,

      name:
        data.name || "",

      date:
        data.date || "",

      type:
        data.type || "Company",

      status:
        data.status || "Active",

      createdAt:
        data.createdAt,

      updatedAt:
        data.updatedAt,
    } as Holiday;
  });
}

/* =========================================================
   GET ACTIVE COMPANY HOLIDAYS

   Attendance history ke liye sirf Active holidays use honge.
========================================================= */

export async function getActiveCompanyHolidays(
  companyId: string
): Promise<Holiday[]> {
  if (!companyId) {
    throw new Error("Company ID is required");
  }

  const holidays =
    await getCompanyHolidays(
      companyId
    );

  return holidays.filter(
    (holiday) =>
      holiday.status ===
        "Active" &&
      Boolean(holiday.date)
  );
}

/* =========================================================
   CREATE HOLIDAY
========================================================= */

export async function createHoliday(data: {
  companyId: string;
  name: string;
  date: string;
  type:
    | "National"
    | "Company"
    | "Optional";
}) {
  if (!data.companyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  if (!data.name?.trim()) {
    throw new Error(
      "Holiday name is required"
    );
  }

  if (!data.date) {
    throw new Error(
      "Holiday date is required"
    );
  }

  const holidayData = {
    companyId:
      data.companyId,

    name:
      data.name.trim(),

    date:
      data.date,

    type:
      data.type,

    status:
      "Active" as const,

    createdAt:
      serverTimestamp(),

    updatedAt:
      serverTimestamp(),
  };

  const ref =
    await addDoc(
      collection(
        db,
        "holidays"
      ),
      holidayData
    );

  return ref.id;
}

/* =========================================================
   UPDATE HOLIDAY
========================================================= */

export async function updateHoliday(
  holidayId: string,
  data: {
    name?: string;
    date?: string;
    type?:
      | "National"
      | "Company"
      | "Optional";
    status?:
      | "Active"
      | "Inactive";
  }
) {
  if (!holidayId) {
    throw new Error(
      "Holiday ID is required"
    );
  }

  const updateData: Record<
    string,
    any
  > = {
    updatedAt:
      serverTimestamp(),
  };

  if (
    data.name !==
    undefined
  ) {
    if (
      !data.name.trim()
    ) {
      throw new Error(
        "Holiday name is required"
      );
    }

    updateData.name =
      data.name.trim();
  }

  if (
    data.date !==
    undefined
  ) {
    if (!data.date) {
      throw new Error(
        "Holiday date is required"
      );
    }

    updateData.date =
      data.date;
  }

  if (
    data.type !==
    undefined
  ) {
    updateData.type =
      data.type;
  }

  if (
    data.status !==
    undefined
  ) {
    updateData.status =
      data.status;
  }

  await updateDoc(
    doc(
      db,
      "holidays",
      holidayId
    ),
    updateData
  );
}

/* =========================================================
   DELETE HOLIDAY
========================================================= */

export async function deleteHoliday(
  holidayId: string
) {
  if (!holidayId) {
    throw new Error(
      "Holiday ID is required"
    );
  }

  await deleteDoc(
    doc(
      db,
      "holidays",
      holidayId
    )
  );
}