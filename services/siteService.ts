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

export async function getCompanySites(
  companyId: string
) {
  if (!companyId) {
    throw new Error("Company ID is required");
  }

  const q = query(
    collection(db, "sites"),
    where("companyId", "==", companyId)
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map((item) => ({
    id: item.id,
    ...item.data(),
  }));
}

export async function createSite(data: {
  companyId: string;
  siteName: string;
  address: string;
  latitude: number;
  longitude: number;
}) {
  if (!data.companyId) {
    throw new Error("Company ID is required");
  }

  if (!data.siteName.trim()) {
    throw new Error("Site name is required");
  }

  if (!data.address.trim()) {
    throw new Error("Site address is required");
  }

  const ref = await addDoc(
    collection(db, "sites"),
    {
      companyId: data.companyId,

      siteName: data.siteName.trim(),

      address: data.address.trim(),

      latitude: data.latitude,

      longitude: data.longitude,

      radiusMeters: 100,

      status: "Active",

      createdAt: serverTimestamp(),

      updatedAt: serverTimestamp(),
    }
  );

  return ref.id;
}

export async function updateSite(
  siteId: string,
  data: {
    siteName?: string;
    address?: string;
    latitude?: number;
    longitude?: number;
    status?: "Active" | "Inactive";
  }
) {
  if (!siteId) {
    throw new Error("Site ID is required");
  }

  await updateDoc(
    doc(db, "sites", siteId),
    {
      ...data,
      updatedAt: serverTimestamp(),
    }
  );
}

export async function deleteSite(
  siteId: string
) {
  if (!siteId) {
    throw new Error("Site ID is required");
  }

  await deleteDoc(
    doc(db, "sites", siteId)
  );
}