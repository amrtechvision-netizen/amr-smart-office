import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

/* =========================================================
CONSTANTS
========================================================= */

const DEFAULT_GEOFENCE_RADIUS = 100;

/* =========================================================
TYPES
========================================================= */

export interface AttendanceActionData {
  employeeId: string;

  /*
   * These fields are kept in the function signature
   * for compatibility with the existing EmployeeAttendance.tsx.
   *
   * The service does NOT trust these values as the source
   * of truth. The employee assignment is loaded again
   * from Firestore.
   */
  companyId: string;
  siteId: string;
  siteName: string;
  shiftId: string;

  latitude: number;
  longitude: number;

  siteLatitude: number;
  siteLongitude: number;
}

interface EmployeeAssignment {
  id?: string;

  employeeId?: string;

  companyId?: string;

  siteId?: string;

  siteName?: string;

  siteAddress?: string;

  latitude?: number;

  longitude?: number;

  radius?: number;

  shiftId?: string;

  updatedAt?: any;
}

/* =========================================================
DATE
========================================================= */

/**
 * Returns today's LOCAL calendar date.
 *
 * IMPORTANT:
 * Do NOT use:
 *
 * new Date().toISOString().split("T")[0]
 *
 * because that converts the date to UTC and can produce
 * the wrong attendance date around midnight.
 */
function getTodayDate() {
  const now = new Date();

  const year = now.getFullYear();

  const month = String(
    now.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    now.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/* =========================================================
NUMBER VALIDATION
========================================================= */

function isValidLatitude(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -90 &&
    value <= 90
  );
}

function isValidLongitude(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= -180 &&
    value <= 180
  );
}

/* =========================================================
GEOFENCE
========================================================= */

/**
 * Calculate distance between two GPS coordinates
 * using the Haversine formula.
 *
 * Result is returned in meters.
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const earthRadius = 6371000;

  const lat1Rad =
    (lat1 * Math.PI) / 180;

  const lat2Rad =
    (lat2 * Math.PI) / 180;

  const deltaLat =
    ((lat2 - lat1) * Math.PI) /
    180;

  const deltaLon =
    ((lon2 - lon1) * Math.PI) /
    180;

  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1Rad) *
      Math.cos(lat2Rad) *
      Math.sin(deltaLon / 2) ** 2;

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return earthRadius * c;
}

/**
 * Check employee location against assigned site.
 *
 * Radius can come from the employee assignment.
 *
 * If no valid radius is supplied,
 * DEFAULT_GEOFENCE_RADIUS is used.
 */
export function isWithinGeofence(
  employeeLatitude: number,
  employeeLongitude: number,
  siteLatitude: number,
  siteLongitude: number,
  radius = DEFAULT_GEOFENCE_RADIUS
) {
  if (
    !isValidLatitude(
      employeeLatitude
    ) ||
    !isValidLongitude(
      employeeLongitude
    )
  ) {
    throw new Error(
      "Invalid employee GPS coordinates."
    );
  }

  if (
    !isValidLatitude(
      siteLatitude
    ) ||
    !isValidLongitude(
      siteLongitude
    )
  ) {
    throw new Error(
      "Invalid assigned site GPS coordinates."
    );
  }

  const safeRadius =
    Number.isFinite(radius) &&
    radius > 0
      ? radius
      : DEFAULT_GEOFENCE_RADIUS;

  const distance =
    calculateDistance(
      employeeLatitude,
      employeeLongitude,
      siteLatitude,
      siteLongitude
    );

  return {
    allowed:
      distance <= safeRadius,

    distance:
      Math.round(distance),

    radius:
      safeRadius,
  };
}

/* =========================================================
TODAY'S ATTENDANCE
========================================================= */

/**
 * Get today's attendance records for an employee.
 */
export async function getTodayAttendance(
  employeeId: string
) {
  if (!employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  const today =
    getTodayDate();

  const q = query(
    collection(
      db,
      "attendance"
    ),
    where(
      "employeeId",
      "==",
      employeeId
    ),
    where(
      "date",
      "==",
      today
    )
  );

  const snapshot =
    await getDocs(q);

  const records =
    snapshot.docs.map(
      (item) => ({
        id: item.id,
        ...item.data(),
      })
    );

  /**
   * Firestore serverTimestamp()
   * can be temporarily null.
   *
   * Records without a timestamp are
   * placed before timestamped records.
   */
  return records.sort(
    (a: any, b: any) => {
      const timeA =
        getTimestampMilliseconds(
          a.createdAt
        );

      const timeB =
        getTimestampMilliseconds(
          b.createdAt
        );

      return timeA - timeB;
    }
  );
}

/* =========================================================
TIMESTAMP
========================================================= */

function getTimestampMilliseconds(
  timestamp: any
) {
  if (!timestamp) {
    return 0;
  }

  if (
    typeof timestamp.toMillis ===
    "function"
  ) {
    return timestamp.toMillis();
  }

  if (
    typeof timestamp.seconds ===
    "number"
  ) {
    return (
      timestamp.seconds * 1000 +
      Math.floor(
        (timestamp.nanoseconds ||
          0) /
          1000000
      )
    );
  }

  if (
    timestamp instanceof Date
  ) {
    return timestamp.getTime();
  }

  return 0;
}

/* =========================================================
LATEST ATTENDANCE
========================================================= */

/**
 * Get the latest attendance action for today.
 */
async function getLatestAttendance(
  employeeId: string
) {
  const records =
    await getTodayAttendance(
      employeeId
    );

  if (!records.length) {
    return null;
  }

  return records[
    records.length - 1
  ];
}

/* =========================================================
ASSIGNMENT
========================================================= */

/**
 * Load the employee's current assignment.
 *
 * Assignment is the source of truth for:
 *
 * company
 * site
 * site coordinates
 * geofence radius
 * shift
 */
async function getRequiredAssignment(
  employeeId: string
): Promise<EmployeeAssignment> {
  const assignment =
    (await getEmployeeAssignment(
      employeeId
    )) as EmployeeAssignment | null;

  if (!assignment) {
    throw new Error(
      "Work site and shift are not assigned."
    );
  }

  if (!assignment.companyId) {
    throw new Error(
      "Employee company assignment is missing."
    );
  }

  if (!assignment.siteId) {
    throw new Error(
      "Employee work site assignment is missing."
    );
  }

  if (!assignment.shiftId) {
    throw new Error(
      "Employee shift assignment is missing."
    );
  }

  if (
    !isValidLatitude(
      assignment.latitude
    ) ||
    !isValidLongitude(
      assignment.longitude
    )
  ) {
    throw new Error(
      "Assigned work site has invalid GPS coordinates."
    );
  }

  return assignment;
}

/* =========================================================
ASSIGNMENT CONSISTENCY
========================================================= */

/**
 * Verify that the values supplied by the UI still match
 * the employee's current assignment.
 *
 * The UI values are NOT trusted as the source of truth.
 */
function validateAssignmentConsistency(
  data: AttendanceActionData,
  assignment: EmployeeAssignment
) {
  if (
    data.companyId &&
    data.companyId !==
      assignment.companyId
  ) {
    throw new Error(
      "Employee company assignment has changed. Please refresh the page."
    );
  }

  if (
    data.siteId &&
    data.siteId !==
      assignment.siteId
  ) {
    throw new Error(
      "Your assigned work site has changed. Please refresh the page."
    );
  }

  if (
    data.shiftId &&
    data.shiftId !==
      assignment.shiftId
  ) {
    throw new Error(
      "Your assigned shift has changed. Please refresh the page."
    );
  }
}

/* =========================================================
VALIDATE EMPLOYEE LOCATION
========================================================= */

function validateEmployeeLocation(
  latitude: number,
  longitude: number
) {
  if (
    !isValidLatitude(
      latitude
    ) ||
    !isValidLongitude(
      longitude
    )
  ) {
    throw new Error(
      "Invalid current location."
    );
  }
}

/* =========================================================
PUNCH IN
========================================================= */

/**
 * Punch In
 *
 * Rules:
 *
 * 1. Employee must have an assignment.
 * 2. Assignment is the source of truth.
 * 3. Employee must be inside assigned geofence.
 * 4. Employee cannot Punch In twice.
 * 5. Multiple work sessions are allowed:
 *
 * Punch In
 *   ↓
 * Punch Out
 *   ↓
 * Punch In
 *   ↓
 * Punch Out
 */
export async function punchIn(
  data: AttendanceActionData
) {
  if (!data.employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  validateEmployeeLocation(
    data.latitude,
    data.longitude
  );

  /**
   * Always load the latest assignment
   * from Firestore.
   */
  const assignment =
    await getRequiredAssignment(
      data.employeeId
    );

  /**
   * Detect stale UI assignment.
   */
  validateAssignmentConsistency(
    data,
    assignment
  );

  /**
   * Assignment is now the source of truth.
   */
  const companyId =
    assignment.companyId!;

  const siteId =
    assignment.siteId!;

  const siteName =
    assignment.siteName?.trim() ||
    data.siteName?.trim() ||
    "";

  const shiftId =
    assignment.shiftId!;

  const siteLatitude =
    Number(
      assignment.latitude
    );

  const siteLongitude =
    Number(
      assignment.longitude
    );

  const assignmentRadius =
    Number(
      assignment.radius
    );

  const radius =
    Number.isFinite(
      assignmentRadius
    ) &&
    assignmentRadius > 0
      ? assignmentRadius
      : DEFAULT_GEOFENCE_RADIUS;

  if (!siteName) {
    throw new Error(
      "Assigned work site name is missing."
    );
  }

  /**
   * Verify employee is within the
   * CURRENTLY assigned site.
   */
  const location =
    isWithinGeofence(
      data.latitude,
      data.longitude,
      siteLatitude,
      siteLongitude,
      radius
    );

  if (!location.allowed) {
    throw new Error(
      `You are ${location.distance} meters away from the assigned site. Punch In is allowed only within ${location.radius} meters.`
    );
  }

  /**
   * Check latest action.
   */
  const latest =
    await getLatestAttendance(
      data.employeeId
    );

  /**
   * Employee is already inside.
   */
  if (
    latest &&
    (latest as any).type ===
      "punch-in"
  ) {
    throw new Error(
      "You are already punched in. Please Punch Out first."
    );
  }

  const today =
    getTodayDate();

  /**
   * Save the CURRENT assignment snapshot.
   */
  const ref =
    await addDoc(
      collection(
        db,
        "attendance"
      ),
      {
        employeeId:
          data.employeeId,

        companyId:
          companyId,

        siteId:
          siteId,

        siteName:
          siteName,

        siteAddress:
          assignment.siteAddress ||
          "",

        shiftId:
          shiftId,

        type:
          "punch-in",

        date:
          today,

        latitude:
          data.latitude,

        longitude:
          data.longitude,

        siteLatitude:
          siteLatitude,

        siteLongitude:
          siteLongitude,

        geofenceRadius:
          radius,

        distanceFromSite:
          location.distance,

        createdAt:
          serverTimestamp(),
      }
    );

  return {
    id: ref.id,

    type:
      "punch-in",

    distance:
      location.distance,

    radius:
      location.radius,

    date:
      today,
  };
}

/* =========================================================
PUNCH OUT
========================================================= */

/**
 * Punch Out
 *
 * Rules:
 *
 * 1. Employee must have an assignment.
 * 2. Assignment is the source of truth.
 * 3. Employee must be inside assigned geofence.
 * 4. Punch In must exist.
 * 5. Latest action must be Punch In.
 */
export async function punchOut(
  data: AttendanceActionData
) {
  if (!data.employeeId) {
    throw new Error(
      "Employee ID is required"
    );
  }

  validateEmployeeLocation(
    data.latitude,
    data.longitude
  );

  /**
   * Always load the latest assignment.
   */
  const assignment =
    await getRequiredAssignment(
      data.employeeId
    );

  /**
   * Detect stale UI assignment.
   */
  validateAssignmentConsistency(
    data,
    assignment
  );

  /**
   * Current assignment is the source
   * of truth.
   */
  const companyId =
    assignment.companyId!;

  const siteId =
    assignment.siteId!;

  const siteName =
    assignment.siteName?.trim() ||
    data.siteName?.trim() ||
    "";

  const shiftId =
    assignment.shiftId!;

  const siteLatitude =
    Number(
      assignment.latitude
    );

  const siteLongitude =
    Number(
      assignment.longitude
    );

  const assignmentRadius =
    Number(
      assignment.radius
    );

  const radius =
    Number.isFinite(
      assignmentRadius
    ) &&
    assignmentRadius > 0
      ? assignmentRadius
      : DEFAULT_GEOFENCE_RADIUS;

  if (!siteName) {
    throw new Error(
      "Assigned work site name is missing."
    );
  }

  /**
   * Verify employee is within the
   * CURRENTLY assigned site.
   */
  const location =
    isWithinGeofence(
      data.latitude,
      data.longitude,
      siteLatitude,
      siteLongitude,
      radius
    );

  if (!location.allowed) {
    throw new Error(
      `You are ${location.distance} meters away from the assigned site. Punch Out is allowed only within ${location.radius} meters.`
    );
  }

  /**
   * Get latest attendance action.
   */
  const latest =
    await getLatestAttendance(
      data.employeeId
    );

  /**
   * No Punch In exists today.
   */
  if (!latest) {
    throw new Error(
      "You must Punch In before Punch Out."
    );
  }

  /**
   * Latest action must be Punch In.
   */
  if (
    (latest as any).type !==
    "punch-in"
  ) {
    throw new Error(
      "You are already punched out. Please Punch In again before Punch Out."
    );
  }

  const today =
    getTodayDate();

  /**
   * Save current assignment snapshot.
   */
  const ref =
    await addDoc(
      collection(
        db,
        "attendance"
      ),
      {
        employeeId:
          data.employeeId,

        companyId:
          companyId,

        siteId:
          siteId,

        siteName:
          siteName,

        siteAddress:
          assignment.siteAddress ||
          "",

        shiftId:
          shiftId,

        type:
          "punch-out",

        date:
          today,

        latitude:
          data.latitude,

        longitude:
          data.longitude,

        siteLatitude:
          siteLatitude,

        siteLongitude:
          siteLongitude,

        geofenceRadius:
          radius,

        distanceFromSite:
          location.distance,

        createdAt:
          serverTimestamp(),
      }
    );

  return {
    id: ref.id,

    type:
      "punch-out",

    distance:
      location.distance,

    radius:
      location.radius,

    date:
      today,
  };
}