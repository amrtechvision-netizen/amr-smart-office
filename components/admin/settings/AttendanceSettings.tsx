"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";

import {
  AttendanceHoliday,
  getAttendanceSettings,
  saveAttendanceSettings,
} from "@/services/attendanceSettingsService";

const DAYS = [
  { id: 0, name: "Sunday" },
  { id: 1, name: "Monday" },
  { id: 2, name: "Tuesday" },
  { id: 3, name: "Wednesday" },
  { id: 4, name: "Thursday" },
  { id: 5, name: "Friday" },
  { id: 6, name: "Saturday" },
];

export default function AttendanceSettings() {
  const { employee } = useAuth();

  const [weeklyOff, setWeeklyOff] =
    useState<number[]>([]);

  const [holidays, setHolidays] =
    useState<AttendanceHoliday[]>([]);

  const [holidayDate, setHolidayDate] =
    useState("");

  const [holidayName, setHolidayName] =
    useState("");

  const [saving, setSaving] =
    useState(false);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    if (!employee?.companyId) {
      return;
    }

    loadSettings();
  }, [employee?.companyId]);

  async function loadSettings() {
    try {
      setLoading(true);

      if (!employee?.companyId) {
        return;
      }

      const settings =
        await getAttendanceSettings(
          employee.companyId
        );

      setWeeklyOff(
        Array.isArray(settings.weeklyOff)
          ? settings.weeklyOff
          : []
      );

      setHolidays(
        Array.isArray(settings.holidays)
          ? settings.holidays
          : []
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load attendance settings"
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleDay(dayId: number) {
    setWeeklyOff((current) => {
      if (current.includes(dayId)) {
        return current.filter(
          (id) => id !== dayId
        );
      }

      return [...current, dayId].sort(
        (a, b) => a - b
      );
    });
  }

  function addHoliday() {
    if (!holidayDate) {
      toast.error(
        "Please select holiday date"
      );
      return;
    }

    if (!holidayName.trim()) {
      toast.error(
        "Please enter holiday name"
      );
      return;
    }

    /**
     * Prevent duplicate holiday date.
     */
    const alreadyExists =
      holidays.some(
        (holiday) =>
          holiday.date === holidayDate
      );

    if (alreadyExists) {
      toast.error(
        "A holiday already exists on this date"
      );
      return;
    }

    const newHoliday: AttendanceHoliday = {
      id: `${holidayDate}-${Date.now()}`,
      date: holidayDate,
      name: holidayName.trim(),
    };

    setHolidays((current) =>
      [...current, newHoliday].sort(
        (a, b) =>
          a.date.localeCompare(b.date)
      )
    );

    setHolidayDate("");
    setHolidayName("");

    toast.success(
      "Holiday added"
    );
  }

  function removeHoliday(
    holidayId: string
  ) {
    setHolidays((current) =>
      current.filter(
        (holiday) =>
          holiday.id !== holidayId
      )
    );
  }

  async function handleSave() {
    try {
      if (!employee?.companyId) {
        toast.error(
          "Company information missing"
        );

        return;
      }

      setSaving(true);

      await saveAttendanceSettings(
        employee.companyId,
        weeklyOff,
        holidays
      );

      toast.success(
        "Attendance settings saved"
      );

      await loadSettings();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to save attendance settings"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6 text-slate-400">
        Loading attendance settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Attendance Settings */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-6">

          <h2 className="text-xl font-bold text-white">
            Attendance Settings
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Configure weekly offs and company
            holidays used by monthly attendance.
          </p>

        </div>

        {/* Weekly Off */}

        <div>

          <h3 className="font-semibold text-white">
            Weekly Off
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            Select the days that should
            automatically appear as Weekly Off
            in monthly attendance.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-4">

            {DAYS.map((day) => {
              const selected =
                weeklyOff.includes(day.id);

              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() =>
                    toggleDay(day.id)
                  }
                  className={`rounded-xl border p-4 text-left transition ${
                    selected
                      ? "border-cyan-500 bg-cyan-600/20 text-cyan-300"
                      : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
                  }`}
                >

                  <div className="flex items-center justify-between">

                    <span className="font-medium">
                      {day.name}
                    </span>

                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected
                          ? "border-cyan-400 bg-cyan-500"
                          : "border-slate-600"
                      }`}
                    >
                      {selected && (
                        <span className="text-xs font-bold text-white">
                          ✓
                        </span>
                      )}
                    </span>

                  </div>

                  {selected && (
                    <p className="mt-2 text-xs text-cyan-400">
                      Weekly Off
                    </p>
                  )}

                </button>
              );
            })}

          </div>

        </div>

        {/* Selected Weekly Off */}

        <div className="mt-5 rounded-xl border border-slate-700 bg-slate-950 p-4">

          <p className="text-sm text-slate-400">
            Selected Weekly Off
          </p>

          <p className="mt-2 font-semibold text-white">

            {weeklyOff.length > 0
              ? weeklyOff
                  .map(
                    (id) =>
                      DAYS.find(
                        (day) =>
                          day.id === id
                      )?.name
                  )
                  .filter(Boolean)
                  .join(", ")
              : "No weekly off selected"}

          </p>

        </div>

      </div>

      {/* Holidays */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-6">

          <h2 className="text-xl font-bold text-white">
            Company Holidays
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Add company holidays. These dates
            will automatically appear as Holiday
            in monthly attendance.
          </p>

        </div>

        {/* Add Holiday */}

        <div className="grid gap-4 md:grid-cols-[180px_1fr_auto]">

          <div>

            <label className="mb-2 block text-sm text-slate-300">
              Holiday Date
            </label>

            <input
              type="date"
              value={holidayDate}
              onChange={(e) =>
                setHolidayDate(
                  e.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />

          </div>

          <div>

            <label className="mb-2 block text-sm text-slate-300">
              Holiday Name
            </label>

            <input
              type="text"
              value={holidayName}
              onChange={(e) =>
                setHolidayName(
                  e.target.value
                )
              }
              onKeyDown={(e) => {
                if (
                  e.key === "Enter"
                ) {
                  e.preventDefault();
                  addHoliday();
                }
              }}
              placeholder="Example: Independence Day"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
            />

          </div>

          <div className="flex items-end">

            <button
              type="button"
              onClick={addHoliday}
              className="w-full rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700 md:w-auto"
            >
              Add Holiday
            </button>

          </div>

        </div>

        {/* Holiday List */}

        <div className="mt-6">

          {holidays.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-6 text-center">

              <p className="text-slate-400">
                No holidays added yet.
              </p>

            </div>
          ) : (
            <div className="space-y-3">

              {holidays.map(
                (holiday) => (

                  <div
                    key={holiday.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-700 bg-slate-950 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >

                    <div>

                      <p className="font-semibold text-white">
                        {holiday.name}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        {formatHolidayDate(
                          holiday.date
                        )}
                      </p>

                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeHoliday(
                          holiday.id
                        )
                      }
                      className="rounded-lg border border-red-900 bg-red-950/30 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-950"
                    >
                      Remove
                    </button>

                  </div>

                )
              )}

            </div>
          )}

        </div>

      </div>

      {/* Summary */}

      <div className="grid gap-4 md:grid-cols-2">

        <div className="rounded-xl border border-cyan-900 bg-cyan-950/30 p-5">

          <p className="text-sm text-cyan-300">
            Weekly Off Days
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {weeklyOff.length}
          </p>

        </div>

        <div className="rounded-xl border border-purple-900 bg-purple-950/30 p-5">

          <p className="text-sm text-purple-300">
            Company Holidays
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {holidays.length}
          </p>

        </div>

      </div>

      {/* Save */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving
            ? "Saving..."
            : "Save Attendance Settings"}
        </button>

      </div>

    </div>
  );
}

function formatHolidayDate(
  date: string
) {
  if (!date) {
    return "-";
  }

  const parsed =
    new Date(
      `${date}T00:00:00`
    );

  if (
    Number.isNaN(
      parsed.getTime()
    )
  ) {
    return date;
  }

  return parsed.toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}