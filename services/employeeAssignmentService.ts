import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export async function getEmployeeAssignment(
  employeeId: string
): Promise<EmployeeAssignment | null> {
  if (!employeeId) {
    throw new Error("Employee ID is required");
  }

  const ref = doc(
    db,
    "employeeAssignments",
    employeeId
  );

  const snap = await getDoc(ref);

  if (!snap.exists()) {
    return null;
  }

  const data = snap.data() as Partial<EmployeeAssignment> | undefined;

  return {
    id: snap.id,
    ...(data ?? {}),
    employeeId: data?.employeeId ?? snap.id,
    companyId: data?.companyId ?? "",
  } as EmployeeAssignment;
}

export async function assignEmployeeSite(
  employeeId: string,
  data: {
    companyId: string;
    siteId: string;
    siteName: string;
    siteAddress: string;
    latitude: number;
    longitude: number;
    radius: number;
    shiftId: string;
  }
) {
  if (!employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  if (!data.companyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  if (!data.siteId) {
    throw new Error(
      "Site ID is required"
    );
  }

  if (!data.siteName?.trim()) {
    throw new Error(
      "Site name is required"
    );
  }

  if (!data.siteAddress?.trim()) {
    throw new Error(
      "Site address is required"
    );
  }

  if (
    typeof data.latitude !== "number" ||
    Number.isNaN(data.latitude)
  ) {
    throw new Error(
      "Valid site latitude is required"
    );
  }

  if (
    typeof data.longitude !== "number" ||
    Number.isNaN(data.longitude)
  ) {
    throw new Error(
      "Valid site longitude is required"
    );
  }

  if (!data.shiftId) {
    throw new Error(
      "Shift is required"
    );
  }

  const ref = doc(
    db,
    "employeeAssignments",
    employeeId
  );

  await setDoc(ref, {
    employeeId,

    companyId:
      data.companyId,

    siteId:
      data.siteId,

    siteName:
      data.siteName.trim(),

    siteAddress:
      data.siteAddress.trim(),

    latitude:
      data.latitude,

    longitude:
      data.longitude,

    radius:
      data.radius || 200,

    shiftId:
      data.shiftId,

    updatedAt:
      serverTimestamp(),
  });

  return true;
}
export interface EmployeeAssignment {
  id: string;

  employeeId: string;
  companyId: string;

  siteId?: string;
  locationId?: string;
  workSiteId?: string;

  siteName?: string;
siteAddress?: string;

radius?: number;

shiftId?: string;
  assignedAt?: any;
  updatedAt?: any;

  status?: string;

  [key: string]: any;
}