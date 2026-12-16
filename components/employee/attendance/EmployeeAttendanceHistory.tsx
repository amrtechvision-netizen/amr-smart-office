"use client";

import {
  getMonthlyAttendance,
} from "@/services/employeeAttendanceHistoryService";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";


/* =========================================================
   TYPES
========================================================= */

interface PunchRecord {
  id?: string;
  type?: "punch-in" | "punch-out";
  date?: string;
  createdAt?: any;
  distanceFromSite?: number;
  siteName?: string;
}

interface AttendanceRecord {
  date: string;
  day: string;

  status:
    | "Present"
    | "Absent"
    | "Weekly Off"
    | "Holiday";

  firstPunchIn: any;
  lastPunchOut: any;

  workingMinutes: number;

  lateMinutes: number;
  earlyMinutes: number;

  punchRecords: PunchRecord[];
}

interface AttendanceSummary {
  present: number;
  absent: number;
  weeklyOff: number;
  holiday: number;

  totalWorkingMinutes: number;

  totalLateMinutes: number;
  totalEarlyMinutes: number;
}

/* =========================================================
   HELPERS
========================================================= */

function getDateFromTimestamp(
  value: any
): Date | null {
  if (!value) {
    return null;
  }

  if (
    typeof value.toDate === "function"
  ) {
    return value.toDate();
  }

  if (
    typeof value.toMillis === "function"
  ) {
    return new Date(value.toMillis());
  }

  if (
    typeof value.seconds === "number"
  ) {
    return new Date(
      value.seconds * 1000 +
        Math.floor(
          (value.nanoseconds || 0) / 1000000
        )
    );
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "string") {
    const date = new Date(value);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
}

function formatTime(
  value: any
) {
  const date =
    getDateFromTimestamp(value);

  if (!date) {
    return "-";
  }

  return date.toLocaleTimeString(
    "en-US",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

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

  if (hours > 0) {
    return `${hours}h ${remaining}m`;
  }

  return `${remaining}m`;
}

function formatWorkingMinutes(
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

function getStatusClass(
  status: AttendanceRecord["status"]
) {
  switch (status) {
    case "Present":
      return "border-green-900 bg-green-600/20 text-green-400";

    case "Absent":
      return "border-red-900 bg-red-600/20 text-red-400";

    case "Weekly Off":
      return "border-yellow-900 bg-yellow-600/20 text-yellow-400";

    case "Holiday":
      return "border-cyan-900 bg-cyan-600/20 text-cyan-400";

    default:
      return "border-slate-700 bg-slate-800 text-slate-400";
  }
}

/* =========================================================
   PUNCH TYPE
========================================================= */

function getPunchTypeLabel(
  type?: string
) {
  if (type === "punch-in") {
    return "Punch In";
  }

  if (type === "punch-out") {
    return "Punch Out";
  }

  return "-";
}

/* =========================================================
   COMPONENT
========================================================= */

interface EmployeeAttendanceHistoryProps {
  onSummaryChange?: (summary: AttendanceSummary | null) => void;
}

export default function EmployeeAttendanceHistory({
  onSummaryChange,
}: EmployeeAttendanceHistoryProps) {
  const { employee } = useAuth();

  const currentDate =
    new Date();

  const [year, setYear] =
    useState(
      currentDate.getFullYear()
    );

  const [month, setMonth] =
    useState(
      currentDate.getMonth() + 1
    );

  const [records, setRecords] =
    useState<AttendanceRecord[]>(
      []
    );

  const [summary, setSummary] =
    useState<AttendanceSummary | null>(
      null
    );

  const [loading, setLoading] =
    useState(true);

  const [expandedDate, setExpandedDate] =
    useState<string | null>(null);

  /* =======================================================
     LOAD MONTHLY ATTENDANCE
  ======================================================= */

  useEffect(() => {
    if (!employee?.id) {
      return;
    }

    loadAttendance();
  }, [
    employee?.id,
    year,
    month,
  ]);

  async function loadAttendance() {
    try {
      setLoading(true);

      if (!employee?.id) {
        return;
      }

      const result =
        await getMonthlyAttendance(
          employee.id,
          year,
          month
        );

      setRecords(
        Array.isArray(
          result?.records
        )
          ? result.records
          : []
      );

      const monthlySummary =
  result?.summary || null;

setSummary(monthlySummary);

onSummaryChange?.(
  monthlySummary
);
    } catch (error) {
      console.error(
        "Failed to load employee attendance history:",
        error
      );

      toast.error(
        "Failed to load attendance history"
      );

      setRecords([]);
setSummary(null);

onSummaryChange?.(null);
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
     MONTH NAME
  ======================================================= */

  const monthName =
    useMemo(() => {
      return new Date(
        year,
        month - 1,
        1
      ).toLocaleDateString(
        "en-US",
        {
          month: "long",
        }
      );
    }, [
      year,
      month,
    ]);

  /* =======================================================
     MONTH NAVIGATION
  ======================================================= */

  function goPreviousMonth() {
    if (month === 1) {
      setMonth(12);
      setYear(
        year - 1
      );

      return;
    }

    setMonth(
      month - 1
    );
  }

  function goNextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear(
        year + 1
      );

      return;
    }

    setMonth(
      month + 1
    );
  }

  /* =======================================================
     EXPAND DAILY PUNCH DETAILS
  ======================================================= */

  function toggleDetails(
    date: string
  ) {
    setExpandedDate(
      (current) =>
        current === date
          ? null
          : date
    );
  }

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6">
        <div className="text-slate-400">
          Loading attendance history...
        </div>
      </div>
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <div className="space-y-6">

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div>
            <h1 className="text-2xl font-bold text-white">
              Attendance History
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              View your monthly attendance,
              working hours, late, early and
              complete punch history.
            </p>
          </div>

          {/* MONTH NAVIGATION */}

          <div className="flex items-center gap-2">

            <button
              type="button"
              onClick={
                goPreviousMonth
              }
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 transition hover:bg-slate-700"
            >
              ←
            </button>

            <div className="min-w-[170px] rounded-xl bg-slate-800 px-5 py-2 text-center font-semibold text-white">
              {monthName} {year}
            </div>

            <button
              type="button"
              onClick={
                goNextMonth
              }
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 transition hover:bg-slate-700"
            >
              →
            </button>

          </div>

        </div>

      </div>

      {/* =================================================
          SUMMARY
      ================================================= */}

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">

          <SummaryCard
            title="Present"
            value={
              summary.present
            }
            className="text-green-400"
          />

          <SummaryCard
            title="Absent"
            value={
              summary.absent
            }
            className="text-red-400"
          />

          <SummaryCard
            title="Weekly Off"
            value={
              summary.weeklyOff
            }
            className="text-yellow-400"
          />

          <SummaryCard
            title="Holiday"
            value={
              summary.holiday
            }
            className="text-cyan-400"
          />

          <SummaryCard
            title="Late"
            value={formatMinutes(
              summary.totalLateMinutes
            )}
            className="text-orange-400"
          />

          <SummaryCard
            title="Early"
            value={formatMinutes(
              summary.totalEarlyMinutes
            )}
            className="text-purple-400"
          />

        </div>
      )}

      {/* =================================================
          TOTAL WORKING HOURS
      ================================================= */}

      {summary && (
        <div className="rounded-2xl border border-cyan-900 bg-cyan-950/20 p-6">

          <p className="text-sm text-slate-400">
            Total Working Hours
          </p>

          <p className="mt-2 text-3xl font-bold text-cyan-400">
            {formatWorkingMinutes(
              summary.totalWorkingMinutes
            )}
          </p>

        </div>
      )}

      {/* =================================================
          MONTHLY RECORD
      ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-5">

          <h2 className="text-xl font-bold text-white">
            Monthly Record
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            {monthName} {year}
          </p>

        </div>

        {records.length === 0 ? (
          <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
            No attendance record found.
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[1000px] border-collapse">

              <thead>

                <tr className="border-b border-slate-700 text-left text-sm text-slate-400">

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
                    First Punch In
                  </th>

                  <th className="px-4 py-4">
                    Last Punch Out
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
                    Details
                  </th>

                </tr>

              </thead>

              <tbody>

                {records.map(
                  (
                    record
                  ) => {

                    const isExpanded =
                      expandedDate ===
                      record.date;

                    const punchRecords =
                      Array.isArray(
                        record.punchRecords
                      )
                        ? record.punchRecords
                        : [];

                    return (
                      <tr
                        key={
                          record.date
                        }
                        className="border-b border-slate-800"
                      >

                        {/* DATE */}

                        <td className="px-4 py-4 font-medium text-white">
                          {record.date}
                        </td>

                        {/* DAY */}

                        <td className="px-4 py-4 text-slate-400">
                          {record.day}
                        </td>

                        {/* STATUS */}

                        <td className="px-4 py-4">

                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
                              record.status
                            )}`}
                          >
                            {
                              record.status
                            }
                          </span>

                        </td>

                        {/* FIRST PUNCH IN */}

                        <td className="px-4 py-4 text-green-400">
                          {formatTime(
                            record.firstPunchIn
                          )}
                        </td>

                        {/* LAST PUNCH OUT */}

                        <td className="px-4 py-4 text-red-400">
                          {formatTime(
                            record.lastPunchOut
                          )}
                        </td>

                        {/* WORKING HOURS */}

                        <td className="px-4 py-4 font-semibold text-cyan-400">
                          {formatWorkingMinutes(
                            record.workingMinutes
                          )}
                        </td>

                        {/* LATE */}

                        <td className="px-4 py-4">

                          {record.lateMinutes >
                          0 ? (
                            <span className="text-orange-400">
                              {formatMinutes(
                                record.lateMinutes
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              -
                            </span>
                          )}

                        </td>

                        {/* EARLY */}

                        <td className="px-4 py-4">

                          {record.earlyMinutes >
                          0 ? (
                            <span className="text-purple-400">
                              {formatMinutes(
                                record.earlyMinutes
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-500">
                              -
                            </span>
                          )}

                        </td>

                        {/* DETAILS */}

                        <td className="px-4 py-4">

                          {punchRecords.length >
                          0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                toggleDetails(
                                  record.date
                                )
                              }
                              className="rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-cyan-400 transition hover:bg-slate-700"
                            >
                              {isExpanded
                                ? "Hide"
                                : `Punches (${punchRecords.length})`}
                            </button>
                          ) : (
                            <span className="text-slate-600">
                              -
                            </span>
                          )}

                        </td>

                      </tr>
                    );
                  }
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* =================================================
          DAILY MULTIPLE PUNCH DETAILS
      ================================================= */}

      {expandedDate && (
        <div className="rounded-2xl bg-slate-900 p-6">

          {(() => {
            const record =
              records.find(
                (item) =>
                  item.date ===
                  expandedDate
              );

            if (!record) {
              return null;
            }

            const punches =
              Array.isArray(
                record.punchRecords
              )
                ? record.punchRecords
                : [];

            return (
              <div>

                <div className="mb-5">

                  <h2 className="text-xl font-bold text-white">
                    Daily Punch Details
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    {record.date}{" "}
                    •{" "}
                    {record.day}
                  </p>

                </div>

                {punches.length ===
                0 ? (
                  <div className="rounded-xl bg-slate-950 p-6 text-center text-slate-400">
                    No punch records found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">

                    <table className="w-full min-w-[700px] border-collapse">

                      <thead>

                        <tr className="border-b border-slate-700 text-left text-sm text-slate-400">

                          <th className="px-4 py-4">
                            #
                          </th>

                          <th className="px-4 py-4">
                            Type
                          </th>

                          <th className="px-4 py-4">
                            Time
                          </th>

                          <th className="px-4 py-4">
                            Site
                          </th>

                          <th className="px-4 py-4">
                            Distance
                          </th>

                        </tr>

                      </thead>

                      <tbody>

                        {punches.map(
                          (
                            punch,
                            index
                          ) => {

                            const isPunchIn =
                              punch.type ===
                              "punch-in";

                            return (
                              <tr
                                key={
                                  punch.id ||
                                  `${record.date}-${index}`
                                }
                                className="border-b border-slate-800"
                              >

                                <td className="px-4 py-4 text-slate-500">
                                  {index +
                                    1}
                                </td>

                                <td className="px-4 py-4">

                                  <span
                                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                                      isPunchIn
                                        ? "border-green-900 bg-green-600/20 text-green-400"
                                        : "border-red-900 bg-red-600/20 text-red-400"
                                    }`}
                                  >
                                    {getPunchTypeLabel(
                                      punch.type
                                    )}
                                  </span>

                                </td>

                                <td
                                  className={`px-4 py-4 font-semibold ${
                                    isPunchIn
                                      ? "text-green-400"
                                      : "text-red-400"
                                  }`}
                                >
                                  {formatTime(
                                    punch.createdAt
                                  )}
                                </td>

                                <td className="px-4 py-4 text-slate-300">
                                  {punch.siteName ||
                                    "-"}
                                </td>

                                <td className="px-4 py-4 text-slate-400">
                                  {typeof punch.distanceFromSite ===
                                  "number"
                                    ? `${punch.distanceFromSite} m`
                                    : "-"}
                                </td>

                              </tr>
                            );
                          }
                        )}

                      </tbody>

                    </table>

                  </div>
                )}

              </div>
            );
          })()}

        </div>
      )}

    </div>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  title,
  value,
  className,
}: {
  title: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <p className="text-sm text-slate-400">
        {title}
      </p>

      <p
        className={`mt-2 text-2xl font-bold ${
          className ||
          "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}