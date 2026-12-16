"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import {
  getMonthlyAttendance,
} from "@/services/monthlyAttendanceService";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

import {
  getCompanyShifts,
} from "@/services/shiftService";

import {
  getEmployeeById,
} from "@/services/employeeService";

import EmployeeDailyAttendanceDetails from "./EmployeeDailyAttendanceDetails";

interface EmployeeMonthlyAttendanceDetailsProps {
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  year: number;
  month: number;
  onClose: () => void;
}

interface AttendanceRecord {
  date: string;
  day: string;

  status:
    | "Present"
    | "Absent"
    | "Weekly Off"
    | "Holiday";

  firstPunchIn: Date | null;
  lastPunchOut: Date | null;

  workingMinutes: number;

  lateMinutes: number;
  earlyMinutes: number;

  punchRecords: any[];
}

interface Shift {
  id?: string;

  name?: string;
  shiftName?: string;

  startTime?: string;
  endTime?: string;

  gracePeriod?: number;

  lateGraceMinutes?: number;
  earlyGraceMinutes?: number;

  lateGrace?: number;
  earlyGrace?: number;

  graceMinutes?: number;

  breakDuration?: number;

  status?: string;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatDate(
  year: number,
  month: number,
  day: number
) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

function parseDateString(
  value: string
) {
  const [
    year,
    month,
    day,
  ] = value.split("-").map(Number);

  return new Date(
    year,
    month - 1,
    day
  );
}

function normalizeDateString(
  value: any
): string | null {
  if (!value) {
    return null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();

    if (
      /^\d{4}-\d{2}-\d{2}$/.test(
        trimmed
      )
    ) {
      return trimmed;
    }

    const match = trimmed.match(
      /^(\d{4})-(\d{2})-(\d{2})/
    );

    if (match) {
      return `${match[1]}-${match[2]}-${match[3]}`;
    }

    const parsed = new Date(trimmed);

    if (!Number.isNaN(parsed.getTime())) {
      return formatDate(
        parsed.getFullYear(),
        parsed.getMonth() + 1,
        parsed.getDate()
      );
    }

    return null;
  }

  if (value instanceof Date) {
    if (
      Number.isNaN(
        value.getTime()
      )
    ) {
      return null;
    }

    return formatDate(
      value.getFullYear(),
      value.getMonth() + 1,
      value.getDate()
    );
  }

  if (
    typeof value?.toDate ===
    "function"
  ) {
    const date = value.toDate();

    if (
      date instanceof Date &&
      !Number.isNaN(
        date.getTime()
      )
    ) {
      return formatDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      );
    }
  }

  if (
    typeof value?.seconds ===
    "number"
  ) {
    const date = new Date(
      value.seconds * 1000
    );

    if (
      !Number.isNaN(
        date.getTime()
      )
    ) {
      return formatDate(
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate()
      );
    }
  }

  return null;
}

function getTodayDateString() {
  const today = new Date();

  return formatDate(
    today.getFullYear(),
    today.getMonth() + 1,
    today.getDate()
  );
}

export default function EmployeeMonthlyAttendanceDetails({
  employeeId,
  employeeName,
  employeeCode,
  department,
  year,
  month,
  onClose,
}: EmployeeMonthlyAttendanceDetailsProps) {
  const [records, setRecords] =
    useState<AttendanceRecord[]>([]);

  const [summary, setSummary] =
    useState({
      present: 0,
      absent: 0,
      weeklyOff: 0,
      holiday: 0,

      totalWorkingMinutes: 0,

      totalLateMinutes: 0,
      totalEarlyMinutes: 0,
    });

  const [loading, setLoading] =
    useState(true);

  const [shift, setShift] =
    useState<Shift | null>(null);

  const [joiningDate, setJoiningDate] =
    useState<string | null>(null);

  const [selectedDate, setSelectedDate] =
    useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadMonthlyDetails() {
      try {
        setLoading(true);

        /**
         * IMPORTANT
         *
         * Never allow undefined/null employeeId
         * to reach Firestore.
         */
        const safeEmployeeId =
          typeof employeeId === "string"
            ? employeeId.trim()
            : "";

        if (!safeEmployeeId) {
          throw new Error(
            "Employee ID is missing."
          );
        }

        if (
          !Number.isInteger(year) ||
          year < 2000 ||
          year > 2100
        ) {
          throw new Error(
            "Invalid attendance year."
          );
        }

        if (
          !Number.isInteger(month) ||
          month < 1 ||
          month > 12
        ) {
          throw new Error(
            "Invalid attendance month."
          );
        }

        /**
         * =========================================
         * LOAD EMPLOYEE
         * =========================================
         *
         * Joining date is required so that:
         *
         * - previous month before joining = hidden
         * - dates before joining = hidden
         */
        const employee =
          await getEmployeeById(
            safeEmployeeId
          );

        if (!employee) {
          throw new Error(
            "Employee not found."
          );
        }

        const employeeJoiningDate =
          normalizeDateString(
            employee.joiningDate
          );

        if (!mounted) {
          return;
        }

        setJoiningDate(
          employeeJoiningDate
        );

        /**
         * =========================================
         * EMPLOYEE ASSIGNMENT
         * =========================================
         */
        const assignment =
          await getEmployeeAssignment(
            safeEmployeeId
          );

        if (!assignment) {
          throw new Error(
            "Employee assignment not found."
          );
        }

        /**
         * =========================================
         * EMPLOYEE SHIFT
         * =========================================
         */
        let assignedShift:
          | Shift
          | null = null;

        const assignmentCompanyId =
          typeof assignment?.companyId ===
          "string"
            ? assignment.companyId.trim()
            : "";

        const assignmentShiftId =
          typeof assignment?.shiftId ===
          "string"
            ? assignment.shiftId.trim()
            : "";

        /**
         * Firestore ko kabhi undefined mat bhejna.
         */
        if (
          assignmentCompanyId &&
          assignmentShiftId
        ) {
          const companyShifts =
            await getCompanyShifts(
              assignmentCompanyId
            );

          assignedShift =
            (companyShifts.find(
              (item: any) =>
                item?.id ===
                assignmentShiftId
            ) as Shift) ||
            null;
        }

        if (!mounted) {
          return;
        }

        setShift(
          assignedShift
        );

        /**
         * =========================================
         * MONTHLY ATTENDANCE
         * =========================================
         */
        const result =
          await getMonthlyAttendance(
            safeEmployeeId,
            year,
            month,
            assignedShift
          );

        if (!mounted) {
          return;
        }

        const resultRecords =
          (result?.records ||
            []) as AttendanceRecord[];

        /**
         * =========================================
         * DATE LIMITS
         * =========================================
         *
         * Attendance can only be shown:
         *
         * 1. joiningDate ke baad
         * 2. current date tak
         *
         * Future date kabhi nahi.
         */
        const today =
          getTodayDateString();

        const filteredRecords =
          resultRecords.filter(
            (record) => {
              if (!record?.date) {
                return false;
              }

              const recordDate =
                normalizeDateString(
                  record.date
                );

              if (!recordDate) {
                return false;
              }

              /**
               * Before joining date
               */
              if (
                employeeJoiningDate &&
                recordDate <
                  employeeJoiningDate
              ) {
                return false;
              }

              /**
               * Future date
               */
              if (
                recordDate >
                today
              ) {
                return false;
              }

              return true;
            }
          );

        setRecords(
          filteredRecords
        );

        /**
         * =========================================
         * RECALCULATE SUMMARY
         * =========================================
         *
         * Because records were filtered by
         * joining date + today.
         */
        const filteredSummary =
          filteredRecords.reduce(
            (
              resultSummary,
              record
            ) => {
              if (
                record.status ===
                "Present"
              ) {
                resultSummary.present += 1;
              }

              if (
                record.status ===
                "Absent"
              ) {
                resultSummary.absent += 1;
              }

              if (
                record.status ===
                "Weekly Off"
              ) {
                resultSummary.weeklyOff += 1;
              }

              if (
                record.status ===
                "Holiday"
              ) {
                resultSummary.holiday += 1;
              }

              resultSummary.totalWorkingMinutes +=
                Number(
                  record.workingMinutes ||
                    0
                );

              resultSummary.totalLateMinutes +=
                Number(
                  record.lateMinutes ||
                    0
                );

              resultSummary.totalEarlyMinutes +=
                Number(
                  record.earlyMinutes ||
                    0
                );

              return resultSummary;
            },
            {
              present: 0,
              absent: 0,
              weeklyOff: 0,
              holiday: 0,

              totalWorkingMinutes: 0,

              totalLateMinutes: 0,
              totalEarlyMinutes: 0,
            }
          );

        setSummary(
          filteredSummary
        );
      } catch (error: any) {
        console.error(
          "Failed to load employee monthly attendance:",
          error
        );

        if (!mounted) {
          return;
        }

        toast.error(
          error?.message ||
            "Failed to load attendance details"
        );

        setRecords([]);

        setSummary({
          present: 0,
          absent: 0,
          weeklyOff: 0,
          holiday: 0,

          totalWorkingMinutes: 0,

          totalLateMinutes: 0,
          totalEarlyMinutes: 0,
        });

        setShift(null);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    /**
     * Do not even start Firestore work
     * when employeeId is invalid.
     */
    if (
      typeof employeeId === "string" &&
      employeeId.trim()
    ) {
      loadMonthlyDetails();
    } else {
      setLoading(false);
      toast.error(
        "Employee ID is missing."
      );
    }

    return () => {
      mounted = false;
    };
  }, [
    employeeId,
    year,
    month,
  ]);

  /**
   * =========================================
   * HELPERS
   * =========================================
   */

  function formatMinutes(
    minutes: number
  ) {
    const safeMinutes =
      Math.max(
        0,
        Number(minutes) || 0
      );

    const hours =
      Math.floor(
        safeMinutes / 60
      );

    const remaining =
      safeMinutes % 60;

    return `${hours}h ${remaining}m`;
  }

  function formatTime(
    date: Date | null
  ) {
    if (!date) {
      return "-";
    }

    return date.toLocaleTimeString(
      "en-IN",
      {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }
    );
  }

  function formatDateDisplay(
    date: string
  ) {
    const normalized =
      normalizeDateString(
        date
      );

    if (!normalized) {
      return "-";
    }

    const [
      dateYear,
      dateMonth,
      dateDay,
    ] = normalized
      .split("-")
      .map(Number);

    const dateObject =
      new Date(
        dateYear,
        dateMonth - 1,
        dateDay
      );

    return dateObject.toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  }

  const monthName =
    new Date(
      year,
      month - 1,
      1
    ).toLocaleDateString(
      "en-US",
      {
        month: "long",
      }
    );

  /**
   * =========================================
   * FINAL SAFETY FILTER
   * =========================================
   */
  const visibleRecords =
    useMemo(() => {
      const today =
        getTodayDateString();

      return records.filter(
        (record) => {
          const recordDate =
            normalizeDateString(
              record.date
            );

          if (!recordDate) {
            return false;
          }

          if (
            joiningDate &&
            recordDate <
              joiningDate
          ) {
            return false;
          }

          if (
            recordDate >
            today
          ) {
            return false;
          }

          return true;
        }
      );
    }, [
      records,
      joiningDate,
    ]);

  /**
   * =========================================
   * LOADING
   * =========================================
   */
  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="rounded-2xl bg-slate-900 px-8 py-10 text-center shadow-2xl">
          <p className="text-lg font-semibold text-cyan-400">
            Loading attendance details...
          </p>

          <p className="mt-2 text-sm text-slate-500">
            Please wait.
          </p>
        </div>
      </div>
    );
  }

  /**
   * =========================================
   * UI
   * =========================================
   */
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">

      <div className="max-h-[92vh] w-full max-w-7xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">

        {/* HEADER */}

        <div className="flex flex-col gap-4 border-b border-slate-800 p-6 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <h2 className="text-2xl font-bold text-white">
              Employee Monthly Attendance
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {monthName} {year}
            </p>

            {joiningDate && (
              <p className="mt-1 text-xs text-slate-500">
                Attendance starts from{" "}
                {formatDateDisplay(
                  joiningDate
                )}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-5 py-2 font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Close
          </button>

        </div>

        <div className="max-h-[82vh] overflow-y-auto">

          {/* EMPLOYEE INFO */}

          <div className="grid grid-cols-1 gap-4 border-b border-slate-800 p-6 md:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-xl bg-slate-950 p-4">
              <p className="text-xs text-slate-500">
                Employee
              </p>

              <p className="mt-1 font-semibold text-white">
                {employeeName}
              </p>
            </div>

            <div className="rounded-xl bg-slate-950 p-4">
              <p className="text-xs text-slate-500">
                Employee ID
              </p>

              <p className="mt-1 font-semibold text-white">
                {employeeCode}
              </p>
            </div>

            <div className="rounded-xl bg-slate-950 p-4">
              <p className="text-xs text-slate-500">
                Department
              </p>

              <p className="mt-1 font-semibold text-white">
                {department || "-"}
              </p>
            </div>

            <div className="rounded-xl bg-slate-950 p-4">
              <p className="text-xs text-slate-500">
                Assigned Shift
              </p>

              <p className="mt-1 font-semibold text-white">
                {shift?.name ||
                  shift?.shiftName ||
                  "-"}
              </p>

              {shift?.startTime &&
                shift?.endTime && (
                  <p className="mt-1 text-xs text-slate-500">
                    {shift.startTime} -{" "}
                    {shift.endTime}
                  </p>
                )}
            </div>

          </div>

          {/* SUMMARY */}

          <div className="grid grid-cols-2 gap-4 p-6 md:grid-cols-4 lg:grid-cols-7">

            <SummaryBox
              label="Present"
              value={summary.present}
              className="text-green-400"
            />

            <SummaryBox
              label="Absent"
              value={summary.absent}
              className="text-red-400"
            />

            <SummaryBox
              label="Weekly Off"
              value={summary.weeklyOff}
              className="text-yellow-400"
            />

            <SummaryBox
              label="Holiday"
              value={summary.holiday}
              className="text-cyan-400"
            />

            <SummaryBox
              label="Working Hours"
              value={formatMinutes(
                summary.totalWorkingMinutes
              )}
              className="text-cyan-400"
            />

            <SummaryBox
              label="Total Late"
              value={formatMinutes(
                summary.totalLateMinutes
              )}
              className="text-orange-400"
            />

            <SummaryBox
              label="Total Early"
              value={formatMinutes(
                summary.totalEarlyMinutes
              )}
              className="text-purple-400"
            />

          </div>

          {/* DAILY ATTENDANCE */}

          <div className="px-6 pb-6">

            <div className="mb-4">
              <h3 className="text-xl font-bold text-white">
                Daily Attendance
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                Only attendance from joining
                date up to today is displayed.
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">

              <table className="w-full min-w-[1350px] border-collapse">

                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950 text-left text-sm text-slate-400">

                    <th className="px-4 py-4">
                      Date
                    </th>

                    <th className="px-4 py-4">
                      Day
                    </th>

                    <th className="px-4 py-4">
                      Status
                    </th>

                    <th className="px-4 py-4">
                      Punch In
                    </th>

                    <th className="px-4 py-4">
                      Punch Out
                    </th>

                    <th className="px-4 py-4">
                      Working Hours
                    </th>

                    <th className="px-4 py-4">
                      Late
                    </th>

                    <th className="px-4 py-4">
                      Early
                    </th>

                    <th className="px-4 py-4">
                      Action
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {visibleRecords.map(
                    (record) => {
                      const lateMinutes =
                        Number(
                          record.lateMinutes ||
                            0
                        );

                      const earlyMinutes =
                        Number(
                          record.earlyMinutes ||
                            0
                        );

                      return (
                        <tr
                          key={
                            record.date
                          }
                          className="border-b border-slate-800 transition hover:bg-slate-800/50"
                        >

                          <td className="px-4 py-4 text-slate-300">
                            {formatDateDisplay(
                              record.date
                            )}
                          </td>

                          <td className="px-4 py-4 text-slate-400">
                            {record.day}
                          </td>

                          <td className="px-4 py-4">

                            {record.status ===
                              "Present" && (
                              <span className="rounded-lg bg-green-500/10 px-3 py-1 text-sm font-semibold text-green-400">
                                Present
                              </span>
                            )}

                            {record.status ===
                              "Absent" && (
                              <span className="rounded-lg bg-red-500/10 px-3 py-1 text-sm font-semibold text-red-400">
                                Absent
                              </span>
                            )}

                            {record.status ===
                              "Weekly Off" && (
                              <span className="rounded-lg bg-yellow-500/10 px-3 py-1 text-sm font-semibold text-yellow-400">
                                Weekly Off
                              </span>
                            )}

                            {record.status ===
                              "Holiday" && (
                              <span className="rounded-lg bg-cyan-500/10 px-3 py-1 text-sm font-semibold text-cyan-400">
                                Holiday
                              </span>
                            )}

                          </td>

                          <td className="px-4 py-4 text-slate-300">
                            {formatTime(
                              record.firstPunchIn
                            )}
                          </td>

                          <td className="px-4 py-4 text-slate-300">
                            {formatTime(
                              record.lastPunchOut
                            )}
                          </td>

                          <td className="px-4 py-4 font-semibold text-cyan-400">
                            {formatMinutes(
                              Number(
                                record.workingMinutes ||
                                  0
                              )
                            )}
                          </td>

                          <td className="px-4 py-4 font-semibold">

                            {lateMinutes >
                            0 ? (
                              <span className="text-orange-400">
                                {formatMinutes(
                                  lateMinutes
                                )}
                              </span>
                            ) : (
                              <span className="text-green-400">
                                On Time
                              </span>
                            )}

                          </td>

                          <td className="px-4 py-4 font-semibold">

                            {earlyMinutes >
                            0 ? (
                              <span className="text-purple-400">
                                {formatMinutes(
                                  earlyMinutes
                                )}
                              </span>
                            ) : (
                              <span className="text-green-400">
                                On Time
                              </span>
                            )}

                          </td>

                          <td className="px-4 py-4">

                            <button
                              type="button"
                              onClick={() =>
                                setSelectedDate(
                                  record.date
                                )
                              }
                              className="whitespace-nowrap rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700"
                            >
                              View Details
                            </button>

                          </td>

                        </tr>
                      );
                    }
                  )}

                  {visibleRecords.length ===
                    0 && (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-12 text-center text-slate-500"
                      >
                        No attendance records
                        found for this period.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

          </div>

        </div>

        {/* DAILY DETAILS */}

        {selectedDate && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">

            <EmployeeDailyAttendanceDetails
              employeeId={
                employeeId
              }
              employeeName={
                employeeName
              }
              date={
                selectedDate
              }
              onClose={() =>
                setSelectedDate(null)
              }
            />

          </div>
        )}

      </div>

    </div>
  );
}

/**
 * =========================================================
 * SUMMARY BOX
 * =========================================================
 */

function SummaryBox({
  label,
  value,
  className,
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className="rounded-xl bg-slate-950 p-4">

      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p
        className={`mt-2 text-xl font-bold ${
          className || "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}