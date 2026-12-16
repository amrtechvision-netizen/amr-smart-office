import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export interface AttendanceHoliday {
  id: string;
  date: string;
  name: string;
}

export interface AttendanceSettings {
  companyId: string;

  weeklyOff: number[];

  holidays: AttendanceHoliday[];

  updatedAt?: any;
}

const DEFAULT_WEEKLY_OFF = [0, 6];

export async function getAttendanceSettings(
  companyId: string
): Promise<AttendanceSettings> {
  if (!companyId) {
    throw new Error("Company ID is required");
  }

  const ref = doc(
    db,
    "attendanceSettings",
    companyId
  );

  const snap = await getDoc(ref);

  /**
   * No settings found
   */
  if (!snap.exists()) {
    return {
      companyId,
      weeklyOff: DEFAULT_WEEKLY_OFF,
      holidays: [],
    };
  }

  const data = snap.data();

  /**
   * Weekly Off
   */
  const weeklyOff =
    Array.isArray(data.weeklyOff)
      ? data.weeklyOff
          .filter(
            (day: any) =>
              typeof day === "number" &&
              day >= 0 &&
              day <= 6
          )
          .sort(
            (a: number, b: number) =>
              a - b
          )
      : DEFAULT_WEEKLY_OFF;

  /**
   * Holidays
   */
  const holidays: AttendanceHoliday[] =
    Array.isArray(data.holidays)
      ? data.holidays
          .filter(
            (holiday: any) =>
              holiday &&
              typeof holiday.date ===
                "string" &&
              typeof holiday.name ===
                "string"
          )
          .map((holiday: any) => ({
            id:
              typeof holiday.id ===
              "string"
                ? holiday.id
                : `${holiday.date}-${holiday.name}`,

            date: holiday.date,

            name:
              holiday.name.trim(),
          }))
      : [];

  return {
    companyId,

    weeklyOff,

    holidays,

    updatedAt:
      data.updatedAt,
  };
}

/**
 * Save Weekly Off + Holidays
 */
export async function saveAttendanceSettings(
  companyId: string,
  weeklyOff: number[],
  holidays: AttendanceHoliday[]
) {
  if (!companyId) {
    throw new Error(
      "Company ID is required"
    );
  }

  /**
   * Validate Weekly Off
   */
  const cleanedWeeklyOff =
    Array.from(
      new Set(
        weeklyOff.filter(
          (day) =>
            Number.isInteger(day) &&
            day >= 0 &&
            day <= 6
        )
      )
    ).sort(
      (a, b) => a - b
    );

  /**
   * Validate Holidays
   */
  const cleanedHolidays =
    holidays
      .filter(
        (holiday) =>
          holiday &&
          holiday.date &&
          holiday.name?.trim()
      )
      .map((holiday) => ({
        id:
          holiday.id ||
          `${holiday.date}-${Date.now()}`,

        date:
          holiday.date,

        name:
          holiday.name.trim(),
      }))
      .sort(
        (a, b) =>
          a.date.localeCompare(
            b.date
          )
      );

  const ref = doc(
    db,
    "attendanceSettings",
    companyId
  );

  await setDoc(
    ref,
    {
      companyId,

      weeklyOff:
        cleanedWeeklyOff,

      holidays:
        cleanedHolidays,

      updatedAt:
        serverTimestamp(),
    },
    {
      merge: true,
    }
  );

  return true;
}