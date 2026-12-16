"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

import {
  getCompanyShifts,
} from "@/services/shiftService";

interface EmployeeDailyAttendanceDetailsProps {
  employeeId: string;
  employeeName: string;
  date: string;
  onClose: () => void;
}

export default function EmployeeDailyAttendanceDetails({
  employeeId,
  employeeName,
  date,
  onClose,
}: EmployeeDailyAttendanceDetailsProps) {
  const [records, setRecords] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [assignment, setAssignment] =
    useState<any>(null);

  const [shift, setShift] =
    useState<any>(null);

  const [site, setSite] =
    useState<any>(null);

  /**
   * =========================================================
   * LOAD DETAILS
   * =========================================================
   */

  useEffect(() => {
    loadDetails();
  }, [
    employeeId,
    date,
  ]);

  async function loadDetails() {
    try {
      setLoading(true);

      setRecords([]);
      setAssignment(null);
      setShift(null);
      setSite(null);

      /**
       * =====================================================
       * LOAD DAILY ATTENDANCE
       * =====================================================
       */

      const attendanceQuery =
        query(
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
            date
          )
        );

      const attendanceSnapshot =
        await getDocs(
          attendanceQuery
        );

      const attendanceRecords =
        attendanceSnapshot.docs
          .map((item) => ({
            id: item.id,
            ...item.data(),
          }))
          .sort(
            (
              a: any,
              b: any
            ) => {
              const dateA =
                getDateFromTimestamp(
                  a.createdAt
                );

              const dateB =
                getDateFromTimestamp(
                  b.createdAt
                );

              if (
                !dateA &&
                !dateB
              ) {
                return 0;
              }

              if (!dateA) {
                return 1;
              }

              if (!dateB) {
                return -1;
              }

              return (
                dateA.getTime() -
                dateB.getTime()
              );
            }
          );

      setRecords(
        attendanceRecords
      );

      /**
       * =====================================================
       * LOAD CURRENT EMPLOYEE ASSIGNMENT
       * =====================================================
       */

      const employeeAssignment =
        await getEmployeeAssignment(
          employeeId
        );

      setAssignment(
        employeeAssignment
      );

      /**
       * =====================================================
       * LOAD CURRENT ASSIGNED SHIFT
       * =====================================================
       */

      if (
        employeeAssignment?.companyId &&
        employeeAssignment?.shiftId
      ) {
        try {
          const companyShifts =
            await getCompanyShifts(
              employeeAssignment.companyId
            );

          const selectedShift =
            companyShifts.find(
              (item: any) =>
                item.id ===
                employeeAssignment.shiftId
            );

          setShift(
            selectedShift || null
          );
        } catch (
          shiftError
        ) {
          console.error(
            "Failed to load shift:",
            shiftError
          );
        }
      }

      /**
       * =====================================================
       * LOAD CURRENT ASSIGNED SITE
       * =====================================================
       */

      const siteId =
        employeeAssignment?.siteId ||
        employeeAssignment?.locationId ||
        employeeAssignment?.workSiteId;

      if (siteId) {
        try {
          const siteQuery =
            query(
              collection(
                db,
                "sites"
              ),
              where(
                "__name__",
                "==",
                siteId
              )
            );

          const siteSnapshot =
            await getDocs(
              siteQuery
            );

          if (
            !siteSnapshot.empty
          ) {
            setSite({
              id: siteSnapshot.docs[0].id,
              ...siteSnapshot
                .docs[0]
                .data(),
            });
          }
        } catch (
          siteError
        ) {
          console.error(
            "Failed to load site:",
            siteError
          );
        }
      }
    } catch (error) {
      console.error(
        "Failed to load daily attendance:",
        error
      );

      toast.error(
        "Failed to load daily attendance"
      );
    } finally {
      setLoading(false);
    }
  }

  /**
   * =========================================================
   * HELPERS
   * =========================================================
   */

  function getDateFromTimestamp(
    value: any
  ): Date | null {
    if (!value) {
      return null;
    }

    try {
      if (
        typeof value.toDate ===
        "function"
      ) {
        return value.toDate();
      }

      if (
        typeof value.seconds ===
        "number"
      ) {
        return new Date(
          value.seconds * 1000
        );
      }

      if (
        value instanceof Date
      ) {
        return value;
      }

      const dateValue =
        new Date(value);

      if (
        Number.isNaN(
          dateValue.getTime()
        )
      ) {
        return null;
      }

      return dateValue;
    } catch {
      return null;
    }
  }

  function formatTime(
    value: any
  ) {
    const dateValue =
      getDateFromTimestamp(
        value
      );

    if (!dateValue) {
      return "-";
    }

    return dateValue.toLocaleTimeString(
      "en-IN",
      {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }
    );
  }

  function formatMinutes(
    minutes: number
  ) {
    if (
      !minutes ||
      minutes <= 0
    ) {
      return "0m";
    }

    const hours =
      Math.floor(
        minutes / 60
      );

    const remaining =
      minutes % 60;

    if (hours > 0) {
      return `${hours}h ${remaining}m`;
    }

    return `${remaining}m`;
  }

  function formatCoordinate(
    value: any
  ) {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "-";
    }

    return String(value);
  }

  function formatDistance(
    value: any
  ) {
    if (
      value === null ||
      value === undefined ||
      value === ""
    ) {
      return "-";
    }

    const number =
      Number(value);

    if (
      Number.isNaN(number)
    ) {
      return String(value);
    }

    return `${Math.round(
      number
    )} meters`;
  }

  /**
   * =========================================================
   * PUNCH RECORDS
   * =========================================================
   */

  const punchIns =
    records.filter(
      (record: any) =>
        record.type ===
        "punch-in"
    );

  const punchOuts =
    records.filter(
      (record: any) =>
        record.type ===
        "punch-out"
    );

  /**
   * =========================================================
   * WORKING SESSIONS
   * =========================================================
   */

  function calculateWorkingData() {
    let total = 0;

    const sessions: {
      punchIn: any;
      punchOut: any;
      minutes: number;
    }[] = [];

    let currentPunchIn:
      | any
      | null = null;

    for (
      const record of records
    ) {
      if (
        record.type ===
        "punch-in"
      ) {
        currentPunchIn =
          record;

        continue;
      }

      if (
        record.type ===
          "punch-out" &&
        currentPunchIn
      ) {
        const start =
          getDateFromTimestamp(
            currentPunchIn.createdAt
          );

        const end =
          getDateFromTimestamp(
            record.createdAt
          );

        if (
          start &&
          end
        ) {
          const minutes =
            Math.max(
              0,
              Math.round(
                (end.getTime() -
                  start.getTime()) /
                  60000
              )
            );

          total += minutes;

          sessions.push({
            punchIn:
              currentPunchIn,

            punchOut:
              record,

            minutes,
          });
        }

        currentPunchIn =
          null;
      }
    }

    return {
      total,
      sessions,
    };
  }

  const workingData =
    calculateWorkingData();

  /**
   * =========================================================
   * FIRST / LAST PUNCH
   * =========================================================
   */

  const firstPunchIn =
    punchIns[0] || null;

  const lastPunchOut =
    punchOuts[
      punchOuts.length - 1
    ] || null;

  /**
   * =========================================================
   * SHIFT
   * =========================================================
   */

  const shiftName =
    shift?.name ||
    shift?.shiftName ||
    assignment?.shiftName ||
    "-";

  const shiftStart =
    shift?.startTime ||
    assignment?.shiftStartTime ||
    "-";

  const shiftEnd =
    shift?.endTime ||
    assignment?.shiftEndTime ||
    "-";

  /**
   * =========================================================
   * SHIFT TIME PARSER
   * =========================================================
   */

  function parseShiftTime(
    selectedDate: string,
    time: string
  ) {
    if (!time) {
      return null;
    }

    const parts =
      String(time).split(":");

    const hours =
      Number(parts[0]);

    const minutes =
      Number(parts[1]);

    if (
      Number.isNaN(hours) ||
      Number.isNaN(minutes)
    ) {
      return null;
    }

    const result =
      new Date(
        `${selectedDate}T00:00:00`
      );

    result.setHours(
      hours,
      minutes,
      0,
      0
    );

    return result;
  }

  /**
   * =========================================================
   * LATE
   * =========================================================
   */

  function calculateLateMinutes() {
    const firstPunchTime =
      getDateFromTimestamp(
        firstPunchIn?.createdAt
      );

    if (
      !firstPunchTime ||
      !shiftStart ||
      shiftStart === "-"
    ) {
      return 0;
    }

    const shiftStartTime =
      parseShiftTime(
        date,
        shiftStart
      );

    if (!shiftStartTime) {
      return 0;
    }

    if (
      firstPunchTime >
      shiftStartTime
    ) {
      return Math.max(
        0,
        Math.round(
          (
            firstPunchTime.getTime() -
            shiftStartTime.getTime()
          ) /
            60000
        )
      );
    }

    return 0;
  }

  /**
   * =========================================================
   * EARLY
   * =========================================================
   */

  function calculateEarlyMinutes() {
    const lastPunchTime =
      getDateFromTimestamp(
        lastPunchOut?.createdAt
      );

    if (
      !lastPunchTime ||
      !shiftEnd ||
      shiftEnd === "-"
    ) {
      return 0;
    }

    const shiftEndTime =
      parseShiftTime(
        date,
        shiftEnd
      );

    if (!shiftEndTime) {
      return 0;
    }

    if (
      lastPunchTime <
      shiftEndTime
    ) {
      return Math.max(
        0,
        Math.round(
          (
            shiftEndTime.getTime() -
            lastPunchTime.getTime()
          ) /
            60000
        )
      );
    }

    return 0;
  }

  const lateMinutes =
    calculateLateMinutes();

  const earlyMinutes =
    calculateEarlyMinutes();

  /**
   * =========================================================
   * SITE
   * =========================================================
   */

  const assignedSite =
    site?.name ||
    site?.siteName ||
    assignment?.siteName ||
    assignment?.locationName ||
    firstPunchIn?.siteName ||
    lastPunchOut?.siteName ||
    "-";

  const siteAddress =
    site?.address ||
    site?.siteAddress ||
    assignment?.siteAddress ||
    assignment?.locationAddress ||
    firstPunchIn?.siteAddress ||
    lastPunchOut?.siteAddress ||
    "-";

  /**
   * =========================================================
   * LOADING
   * =========================================================
   */

  if (loading) {
    return (
      <div className="max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">
        <div className="p-10 text-center text-cyan-400">
          Loading daily attendance...
        </div>
      </div>
    );
  }

  /**
   * =========================================================
   * RENDER
   * =========================================================
   */

  return (
    <div className="max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl bg-slate-900 shadow-2xl">

      {/* HEADER */}

      <div className="flex items-center justify-between border-b border-slate-700 p-6">

        <div>
          <h2 className="text-xl font-bold text-white">
            Daily Attendance Details
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            {employeeName}
          </p>

          <p className="text-sm text-slate-500">
            {date}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 transition hover:bg-slate-700"
        >
          Close
        </button>

      </div>

      {/* CONTENT */}

      <div className="max-h-[82vh] overflow-y-auto p-6">

        <div className="space-y-6">

          {/* EMPLOYEE / ASSIGNMENT */}

          <div className="grid gap-4 md:grid-cols-2">

            <div className="rounded-xl bg-slate-950 p-5">

              <h3 className="mb-4 text-lg font-semibold text-white">
                Employee & Assignment
              </h3>

              <div className="space-y-3">

                <InfoRow
                  label="Employee"
                  value={employeeName}
                />

                <InfoRow
                  label="Date"
                  value={date}
                />

                <InfoRow
                  label="Assigned Site"
                  value={assignedSite}
                />

                <InfoRow
                  label="Site Address"
                  value={siteAddress}
                />

              </div>

            </div>

            <div className="rounded-xl bg-slate-950 p-5">

              <h3 className="mb-4 text-lg font-semibold text-white">
                Shift
              </h3>

              <div className="space-y-3">

                <InfoRow
                  label="Shift"
                  value={shiftName}
                />

                <InfoRow
                  label="Shift Start"
                  value={shiftStart}
                />

                <InfoRow
                  label="Shift End"
                  value={shiftEnd}
                />

                <InfoRow
                  label="Assignment"
                  value={
                    assignment
                      ? "Assigned"
                      : "-"
                  }
                />

              </div>

            </div>

          </div>

          {/* SUMMARY */}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">

            <SummaryBox
              label="Punch In"
              value={
                punchIns.length
              }
              className="text-green-400"
            />

            <SummaryBox
              label="Punch Out"
              value={
                punchOuts.length
              }
              className="text-red-400"
            />

            <SummaryBox
              label="Sessions"
              value={
                workingData
                  .sessions
                  .length
              }
              className="text-cyan-400"
            />

            <SummaryBox
              label="Total Working"
              value={formatMinutes(
                workingData.total
              )}
              className="text-cyan-400"
            />

            <SummaryBox
              label="Late"
              value={
                lateMinutes > 0
                  ? formatMinutes(
                      lateMinutes
                    )
                  : "On Time"
              }
              className={
                lateMinutes > 0
                  ? "text-orange-400"
                  : "text-green-400"
              }
            />

            <SummaryBox
              label="Early"
              value={
                earlyMinutes > 0
                  ? formatMinutes(
                      earlyMinutes
                    )
                  : "On Time"
              }
              className={
                earlyMinutes > 0
                  ? "text-purple-400"
                  : "text-green-400"
              }
            />

          </div>

          {/* FIRST / LAST PUNCH */}

          <div className="grid gap-4 md:grid-cols-2">

            <div className="rounded-xl border border-green-900 bg-green-950/20 p-5">

              <p className="text-sm text-slate-400">
                First Punch In
              </p>

              <p className="mt-2 text-2xl font-bold text-green-400">
                {firstPunchIn
                  ? formatTime(
                      firstPunchIn.createdAt
                    )
                  : "-"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Shift Start:{" "}
                {shiftStart}
              </p>

            </div>

            <div className="rounded-xl border border-red-900 bg-red-950/20 p-5">

              <p className="text-sm text-slate-400">
                Last Punch Out
              </p>

              <p className="mt-2 text-2xl font-bold text-red-400">
                {lastPunchOut
                  ? formatTime(
                      lastPunchOut.createdAt
                    )
                  : "-"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Shift End:{" "}
                {shiftEnd}
              </p>

            </div>

          </div>

          {/* SESSIONS */}

          <div className="rounded-xl bg-slate-950 p-5">

            <h3 className="mb-4 text-lg font-semibold text-white">
              Attendance Sessions
            </h3>

            {workingData.sessions.length ===
            0 ? (
              <div className="rounded-xl bg-slate-900 p-6 text-center text-slate-400">
                No completed Punch In → Punch Out
                session found.
              </div>
            ) : (
              <div className="overflow-x-auto">

                <table className="w-full min-w-[1100px]">

                  <thead>
                    <tr className="border-b border-slate-700 text-left text-sm text-slate-400">

                      <th className="px-4 py-3">
                        Session
                      </th>

                      <th className="px-4 py-3">
                        Punch In
                      </th>

                      <th className="px-4 py-3">
                        Punch Out
                      </th>

                      <th className="px-4 py-3">
                        Working
                      </th>

                      <th className="px-4 py-3">
                        In GPS
                      </th>

                      <th className="px-4 py-3">
                        Out GPS
                      </th>

                      <th className="px-4 py-3">
                        In Distance
                      </th>

                      <th className="px-4 py-3">
                        Out Distance
                      </th>

                    </tr>
                  </thead>

                  <tbody>

                    {workingData.sessions.map(
                      (
                        session,
                        index
                      ) => {
                        const punchIn =
                          session.punchIn;

                        const punchOut =
                          session.punchOut;

                        const inLatitude =
                          punchIn.latitude ??
                          punchIn.lat ??
                          punchIn.location?.latitude ??
                          punchIn.location?.lat;

                        const inLongitude =
                          punchIn.longitude ??
                          punchIn.lng ??
                          punchIn.location?.longitude ??
                          punchIn.location?.lng;

                        const outLatitude =
                          punchOut.latitude ??
                          punchOut.lat ??
                          punchOut.location?.latitude ??
                          punchOut.location?.lat;

                        const outLongitude =
                          punchOut.longitude ??
                          punchOut.lng ??
                          punchOut.location?.longitude ??
                          punchOut.location?.lng;

                        return (
                          <tr
                            key={
                              punchIn.id ||
                              index
                            }
                            className="border-b border-slate-800"
                          >

                            <td className="px-4 py-4 font-semibold text-white">
                              #{index + 1}
                            </td>

                            <td className="px-4 py-4 text-green-400">
                              {formatTime(
                                punchIn.createdAt
                              )}
                            </td>

                            <td className="px-4 py-4 text-red-400">
                              {formatTime(
                                punchOut.createdAt
                              )}
                            </td>

                            <td className="px-4 py-4 font-semibold text-cyan-400">
                              {formatMinutes(
                                session.minutes
                              )}
                            </td>

                            <td className="px-4 py-4 text-xs text-slate-400">
                              {formatCoordinate(
                                inLatitude
                              )}
                              <br />
                              {formatCoordinate(
                                inLongitude
                              )}
                            </td>

                            <td className="px-4 py-4 text-xs text-slate-400">
                              {formatCoordinate(
                                outLatitude
                              )}
                              <br />
                              {formatCoordinate(
                                outLongitude
                              )}
                            </td>

                            <td className="px-4 py-4 text-slate-400">
                              {formatDistance(
                                punchIn.distanceFromSite
                              )}
                            </td>

                            <td className="px-4 py-4 text-slate-400">
                              {formatDistance(
                                punchOut.distanceFromSite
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

          {/* LATE / EARLY */}

          <div className="grid gap-4 md:grid-cols-2">

            <div className="rounded-xl border border-orange-900 bg-orange-950/20 p-5">

              <p className="text-sm text-slate-400">
                Late
              </p>

              <p
                className={`mt-2 text-2xl font-bold ${
                  lateMinutes > 0
                    ? "text-orange-400"
                    : "text-green-400"
                }`}
              >
                {lateMinutes > 0
                  ? formatMinutes(
                      lateMinutes
                    )
                  : "On Time"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Punch In:{" "}
                {firstPunchIn
                  ? formatTime(
                      firstPunchIn.createdAt
                    )
                  : "-"}
                {" • "}
                Shift Start:{" "}
                {shiftStart}
              </p>

            </div>

            <div className="rounded-xl border border-purple-900 bg-purple-950/20 p-5">

              <p className="text-sm text-slate-400">
                Early
              </p>

              <p
                className={`mt-2 text-2xl font-bold ${
                  earlyMinutes > 0
                    ? "text-purple-400"
                    : "text-green-400"
                }`}
              >
                {earlyMinutes > 0
                  ? formatMinutes(
                      earlyMinutes
                    )
                  : "On Time"}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Punch Out:{" "}
                {lastPunchOut
                  ? formatTime(
                      lastPunchOut.createdAt
                    )
                  : "-"}
                {" • "}
                Shift End:{" "}
                {shiftEnd}
              </p>

            </div>

          </div>

          {/* TIMELINE */}

          <div className="rounded-xl bg-slate-950 p-5">

            <h3 className="mb-4 text-lg font-semibold text-white">
              Attendance Timeline
            </h3>

            {records.length ===
            0 ? (
              <div className="rounded-xl bg-slate-900 p-6 text-center text-slate-400">
                No attendance records found.
              </div>
            ) : (
              <div className="space-y-3">

                {records.map(
                  (
                    record: any,
                    index: number
                  ) => {
                    const isPunchIn =
                      record.type ===
                      "punch-in";

                    const latitude =
                      record.latitude ??
                      record.lat ??
                      record.location?.latitude ??
                      record.location?.lat;

                    const longitude =
                      record.longitude ??
                      record.lng ??
                      record.location?.longitude ??
                      record.location?.lng;

                    return (
                      <div
                        key={
                          record.id ||
                          index
                        }
                        className="rounded-xl bg-slate-800 p-4"
                      >

                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                          <div className="flex items-center gap-3">

                            <div
                              className={`h-3 w-3 shrink-0 rounded-full ${
                                isPunchIn
                                  ? "bg-green-500"
                                  : "bg-red-500"
                              }`}
                            />

                            <div>

                              <p
                                className={`font-semibold ${
                                  isPunchIn
                                    ? "text-green-400"
                                    : "text-red-400"
                                }`}
                              >
                                {isPunchIn
                                  ? "Punch In"
                                  : "Punch Out"}
                              </p>

                              <p className="text-xs text-slate-500">
                                Event #
                                {index + 1}
                              </p>

                            </div>

                          </div>

                          <div className="text-sm font-medium text-slate-300">
                            {formatTime(
                              record.createdAt
                            )}
                          </div>

                        </div>

                        <div className="mt-4 grid gap-4 border-t border-slate-700 pt-4 sm:grid-cols-2 lg:grid-cols-3">

                          <div>

                            <p className="text-xs text-slate-500">
                              GPS
                            </p>

                            <p className="mt-1 break-all text-xs text-slate-300">
                              {formatCoordinate(
                                latitude
                              )}
                              ,{" "}
                              {formatCoordinate(
                                longitude
                              )}
                            </p>

                          </div>

                          <div>

                            <p className="text-xs text-slate-500">
                              Distance From Site
                            </p>

                            <p className="mt-1 text-sm text-slate-300">
                              {formatDistance(
                                record.distanceFromSite
                              )}
                            </p>

                          </div>

                          <div>

                            <p className="text-xs text-slate-500">
                              Site
                            </p>

                            <p className="mt-1 break-words text-sm text-slate-300">
                              {record.siteName ||
                                assignedSite}
                            </p>

                          </div>

                        </div>

                      </div>
                    );
                  }
                )}

              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * INFO ROW
 * =========================================================
 */

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: any;
}) {
  return (
    <div className="flex flex-col gap-1">

      <span className="text-xs text-slate-500">
        {label}
      </span>

      <span className="break-words text-sm font-medium text-slate-200">
        {value || "-"}
      </span>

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
    <div className="rounded-xl bg-slate-800 p-4">

      <p className="text-sm text-slate-400">
        {label}
      </p>

      <p
        className={`mt-2 text-xl font-bold ${
          className ||
          "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}