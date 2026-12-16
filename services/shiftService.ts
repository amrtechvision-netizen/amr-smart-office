import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export async function getCompanyShifts(
  companyId: string
) {
  const q = query(
    collection(db, "shifts"),
    where("companyId", "==", companyId)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export async function createShift(data: {
  companyId: string;
  name: string;
  startTime: string;
  endTime: string;
  gracePeriod: number;
  breakDuration: number;
}) {
  if (!data.companyId) {
    throw new Error("Company ID is required");
  }

  const ref = await addDoc(
    collection(db, "shifts"),
    {
      companyId: data.companyId,

      name: data.name,

      startTime: data.startTime,

      endTime: data.endTime,

      gracePeriod: data.gracePeriod,

      breakDuration: data.breakDuration,

      status: "Active",

      createdAt: serverTimestamp(),

      updatedAt: serverTimestamp(),
    }
  );

  return ref.id;
}

export async function updateShift(
  shiftId: string,
  data: {
    name?: string;
    startTime?: string;
    endTime?: string;
    gracePeriod?: number;
    breakDuration?: number;
    status?: "Active" | "Inactive";
  }
) {
  await updateDoc(
    doc(db, "shifts", shiftId),
    {
      ...data,
      updatedAt: serverTimestamp(),
    }
  );
}

export async function deleteShift(
  shiftId: string
) {
  await deleteDoc(
    doc(db, "shifts", shiftId)
  );
}