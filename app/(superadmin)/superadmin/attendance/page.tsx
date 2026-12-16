"use client";

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { getAllEmployees } from "@/services/employeeService";
import { getEmployeeAssignment } from "@/services/employeeAssignmentService";
import { getCompanyShifts } from "@/services/shiftService";
import {
  getMonthlyAttendance,
} from "@/services/monthlyAttendanceService";

/* =========================================================
TYPES
========================================================= */

interface AttendanceRecord {
  id: string;
  employeeId?: string;
  companyId?: string;

  siteId?: string;
  siteName?: string;
  siteAddress?: string;

  shiftId?: string;

  type?: "punch-in" | "punch-out";

  date?: string;

  latitude?: number;
  longitude?: number;

  siteLatitude?: number;
  siteLongitude?: number;

  geofenceRadius?: number;
  distanceFromSite?: number;

  createdAt?: any;
}

interface EmployeeInfo {
  id?: string;
  fullName?: string;
  employeeId?: string;

  companyId?: string;
  companyName?: string;

  email?: string;
  phone?: string;

  department?: string;
  designation?: string;

  joiningDate?: any;
}

interface CompanyInfo {
  id: string;
  companyId: string;
  companyName: string;
}

interface ShiftInfo {
  id?: string;
  name?: string;
  shiftName?: string;

  startTime?: string;
  endTime?: string;

  companyId?: string;
}

interface TodayEmployeeAttendance {
  employee: EmployeeInfo;

  records: AttendanceRecord[];

  firstPunchIn: AttendanceRecord | null;
  lastPunchOut: AttendanceRecord | null;

  punchInTime: Date | null;
  punchOutTime: Date | null;

  workingMinutes: number;

  status: "Present" | "Absent";
}

interface AssignmentInfo {
  employeeId?: string;
  companyId?: string;

  siteId?: string;
  siteName?: string;
  siteAddress?: string;

  shiftId?: string;
}

/* =========================================================
DATE HELPERS
========================================================= */

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function getTodayDateString() {
  const today = new Date();

  return `${today.getFullYear()}-${pad(
    today.getMonth() + 1
  )}-${pad(today.getDate())}`;
}

/* =========================================================
TIMESTAMP
========================================================= */

function getDateFromTimestamp(
  timestamp: any
): Date | null {
  if (!timestamp) {
    return null;
  }

  if (
    typeof timestamp.toDate === "function"
  ) {
    return timestamp.toDate();
  }

  if (
    typeof timestamp.toMillis === "function"
  ) {
    return new Date(
      timestamp.toMillis()
    );
  }

  if (
    typeof timestamp.seconds === "number"
  ) {
    return new Date(
      timestamp.seconds * 1000 +
        Math.floor(
          (timestamp.nanoseconds || 0) /
            1000000
        )
    );
  }

  if (timestamp instanceof Date) {
    return timestamp;
  }

  if (typeof timestamp === "string") {
    const date = new Date(timestamp);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
}

/* =========================================================
FORMAT TIME
========================================================= */

function formatTime(
  timestamp: any
) {
  const date =
    getDateFromTimestamp(timestamp);

  if (!date) {
    return "-";
  }

  return date.toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

/* =========================================================
FORMAT DATE TIME
========================================================= */

function formatDateTime(
  timestamp: any
) {
  const date =
    getDateFromTimestamp(timestamp);

  if (!date) {
    return "-";
  }

  return date.toLocaleString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}

/* =========================================================
WORKING MINUTES
========================================================= */

function calculateWorkingMinutes(
  records: AttendanceRecord[]
) {
  const sorted = [...records].sort(
    (a, b) => {
      const aDate =
        getDateFromTimestamp(
          a.createdAt
        );

      const bDate =
        getDateFromTimestamp(
          b.createdAt
        );

      if (!aDate || !bDate) {
        return 0;
      }

      return (
        aDate.getTime() -
        bDate.getTime()
      );
    }
  );

  let total = 0;

  let openPunchIn:
    | Date
    | null = null;

  for (const record of sorted) {
    const timestamp =
      getDateFromTimestamp(
        record.createdAt
      );

    if (!timestamp) {
      continue;
    }

    if (
      record.type === "punch-in"
    ) {
      if (!openPunchIn) {
        openPunchIn = timestamp;
      }

      continue;
    }

    if (
      record.type === "punch-out" &&
      openPunchIn
    ) {
      total += Math.max(
        0,
        Math.round(
          (timestamp.getTime() -
            openPunchIn.getTime()) /
            60000
        )
      );

      openPunchIn = null;
    }
  }

  return total;
}

/* =========================================================
FORMAT MINUTES
========================================================= */

function formatMinutes(
  minutes: number
) {
  const safe = Math.max(
    0,
    Number(minutes) || 0
  );

  const hours = Math.floor(
    safe / 60
  );

  const remaining = safe % 60;

  return `${hours}h ${pad(
    remaining
  )}m`;
}

/* =========================================================
GET PUNCH RECORDS
========================================================= */

function getSortedRecords(
  records: AttendanceRecord[]
) {
  return [...records].sort(
    (a, b) => {
      const aDate =
        getDateFromTimestamp(
          a.createdAt
        );

      const bDate =
        getDateFromTimestamp(
          b.createdAt
        );

      if (!aDate || !bDate) {
        return 0;
      }

      return (
        aDate.getTime() -
        bDate.getTime()
      );
    }
  );
}

/* =========================================================
FIRST PUNCH IN
========================================================= */

function getFirstPunchIn(
  records: AttendanceRecord[]
) {
  const sorted =
    getSortedRecords(records);

  return (
    sorted.find(
      (record) =>
        record.type ===
        "punch-in"
    ) || null
  );
}

/* =========================================================
LAST PUNCH OUT
========================================================= */

function getLastPunchOut(
  records: AttendanceRecord[]
) {
  const sorted =
    getSortedRecords(records);

  for (
    let index =
      sorted.length - 1;
    index >= 0;
    index--
  ) {
    if (
      sorted[index].type ===
      "punch-out"
    ) {
      return sorted[index];
    }
  }

  return null;
}

/* =========================================================
DETAIL ROW
========================================================= */

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start justify-between gap-5 border-b border-slate-800 pb-3 last:border-b-0 last:pb-0">
      <span className="text-sm text-slate-500">
        {label}
      </span>

      <span className="max-w-[62%] break-words text-right text-sm font-medium text-slate-200">
        {value}
      </span>
    </div>
  );
}

/* =========================================================
MAIN PAGE
========================================================= */

export default function SuperAdminAttendancePage() {
  const [records, setRecords] =
    useState<AttendanceRecord[]>([]);

  const [employees, setEmployees] =
    useState<EmployeeInfo[]>([]);

  const [companies, setCompanies] =
    useState<CompanyInfo[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [search, setSearch] =
    useState("");

  const [companyFilter, setCompanyFilter] =
    useState("");

  const [punchFilter, setPunchFilter] =
    useState("");

  const [
    selectedEmployee,
    setSelectedEmployee,
  ] =
    useState<EmployeeInfo | null>(
      null
    );

  const [
    selectedAssignment,
    setSelectedAssignment,
  ] =
    useState<AssignmentInfo | null>(
      null
    );

  const [
    selectedShift,
    setSelectedShift,
  ] =
    useState<ShiftInfo | null>(
      null
    );

  const [
    detailsLoading,
    setDetailsLoading,
  ] =
    useState(false);

  const [
    monthlyLoading,
    setMonthlyLoading,
  ] =
    useState(false);

  const [
    monthlyAttendance,
    setMonthlyAttendance,
  ] =
    useState<any | null>(null);

  const [
    monthlyYear,
    setMonthlyYear,
  ] =
    useState(
      new Date().getFullYear()
    );

  const [
    monthlyMonth,
    setMonthlyMonth,
  ] =
    useState(
      new Date().getMonth() + 1
    );

  /* =======================================================
  TODAY
  ======================================================= */

  const today =
    getTodayDateString();

  /* =======================================================
  LOAD DATA
  ======================================================= */

  useEffect(() => {
    loadAttendancePage();
  }, []);

  async function loadAttendancePage() {
    try {
      setLoading(true);

      /* ===================================================
      LOAD TODAY ATTENDANCE

      Only today's records are needed for the dashboard.
      =================================================== */

      const attendanceQuery =
        query(
          collection(
            db,
            "attendance"
          ),
          where(
            "date",
            "==",
            getTodayDateString()
          )
        );

      const attendanceSnapshot =
        await getDocs(
          attendanceQuery
        );

      const attendanceData =
        attendanceSnapshot.docs.map(
          (attendanceDoc) =>
            ({
              id:
                attendanceDoc.id,
              ...attendanceDoc.data(),
            } as AttendanceRecord)
        );

      setRecords(
        attendanceData
      );

      /* ===================================================
      LOAD ALL EMPLOYEES

      This is the source for Today's Attendance.

      Therefore employees with no punch are also visible.
      =================================================== */

      const employeeData =
        await getAllEmployees();

      const normalizedEmployees: EmployeeInfo[] =
        employeeData.map(
          (employee: any) => ({
            id:
              employee.id,

            fullName:
              employee.fullName ||
              `${employee.firstName || ""} ${
                employee.lastName || ""
              }`.trim(),

            employeeId:
              employee.employeeId,

            companyId:
              employee.companyId,

            companyName:
              employee.companyName,

            email:
              employee.email,

            phone:
              employee.phone,

            department:
              employee.department,

            designation:
              employee.designation,

            joiningDate:
              employee.joiningDate,
          })
        );

      setEmployees(
        normalizedEmployees
      );

      /* ===================================================
      LOAD ALL COMPANIES

      Company dropdown is NOT dependent on attendance.
      =================================================== */

      const companySnapshot =
        await getDocs(
          collection(
            db,
            "companies"
          )
        );

      const companyData: CompanyInfo[] =
        companySnapshot.docs
          .map(
            (companyDoc) => {
              const company =
                companyDoc.data();

              const companyId =
                typeof company.companyId ===
                "string"
                  ? company.companyId
                      .trim()
                      .toUpperCase()
                  : "";

              if (!companyId) {
                return null;
              }

              return {
                id:
                  companyDoc.id,

                companyId,

                companyName:
                  company.companyName ||
                  company.name ||
                  "",
              };
            }
          )
          .filter(
            Boolean
          ) as CompanyInfo[];

      companyData.sort(
        (a, b) =>
          a.companyId.localeCompare(
            b.companyId
          )
      );

      setCompanies(
        companyData
      );
    } catch (error) {
      console.error(
        "Failed to load Super Admin attendance:",
        error
      );

      setRecords([]);
      setEmployees([]);
      setCompanies([]);
    } finally {
      setLoading(false);
    }
  }

  /* =======================================================
  COMPANY NAME
  ======================================================= */

  function getCompanyName(
    companyId?: string
  ) {
    if (!companyId) {
      return "-";
    }

    const company =
      companies.find(
        (item) =>
          item.companyId ===
          companyId
      );

    return (
      company?.companyName ||
      "-"
    );
  }

  /* =======================================================
  EMPLOYEE ATTENDANCE MAP
  ======================================================= */

  const employeeAttendance =
    useMemo(() => {
      const map: Record<
        string,
        AttendanceRecord[]
      > = {};

      records.forEach(
        (record) => {
          if (!record.employeeId) {
            return;
          }

          if (!map[record.employeeId]) {
            map[record.employeeId] =
              [];
          }

          map[
            record.employeeId
          ].push(record);
        }
      );

      return map;
    }, [records]);

  /* =======================================================
  TODAY EMPLOYEE LIST
  ======================================================= */

  const todayAttendance =
    useMemo(() => {
      const searchText =
        search
          .trim()
          .toLowerCase();

      return employees
        .map(
          (employee) => {
            const employeeKeys =
              [
                employee.id,
                employee.employeeId,
              ].filter(
                Boolean
              ) as string[];

            let employeeRecords: AttendanceRecord[] =
              [];

            for (
              const key of employeeKeys
            ) {
              if (
                employeeAttendance[
                  key
                ]
              ) {
                employeeRecords = [
                  ...employeeRecords,
                  ...employeeAttendance[
                    key
                  ],
                ];
              }
            }

            const uniqueRecords =
              Array.from(
                new Map(
                  employeeRecords.map(
                    (record) => [
                      record.id,
                      record,
                    ]
                  )
                ).values()
              );

            const sortedRecords =
              getSortedRecords(
                uniqueRecords
              );

            const firstPunchIn =
              getFirstPunchIn(
                sortedRecords
              );

            const lastPunchOut =
              getLastPunchOut(
                sortedRecords
              );

            const hasPunchIn =
              Boolean(
                firstPunchIn
              );

            const hasPunchOut =
              Boolean(
                lastPunchOut
              );

            const status =
              hasPunchIn ||
              hasPunchOut
                ? "Present"
                : "Absent";

            return {
              employee,

              records:
                sortedRecords,

              firstPunchIn,

              lastPunchOut,

              punchInTime:
                firstPunchIn
                  ? getDateFromTimestamp(
                      firstPunchIn.createdAt
                    )
                  : null,

              punchOutTime:
                lastPunchOut
                  ? getDateFromTimestamp(
                      lastPunchOut.createdAt
                    )
                  : null,

              workingMinutes:
                calculateWorkingMinutes(
                  sortedRecords
                ),

              status,
            };
          }
        )
        .filter(
          (item) => {
            const employee =
              item.employee;

            const companyId =
              employee.companyId ||
              "";

            const matchesSearch =
              !searchText ||
              (
                employee.fullName ||
                ""
              )
                .toLowerCase()
                .includes(
                  searchText
                ) ||
              (
                employee.employeeId ||
                ""
              )
                .toLowerCase()
                .includes(
                  searchText
                ) ||
              companyId
                .toLowerCase()
                .includes(
                  searchText
                ) ||
              getCompanyName(
                companyId
              )
                .toLowerCase()
                .includes(
                  searchText
                );

            const matchesCompany =
              !companyFilter ||
              companyId ===
                companyFilter;

            const matchesPunch =
              !punchFilter ||
              (
                punchFilter ===
                  "punched-in" &&
                Boolean(
                  item.firstPunchIn
                )
              ) ||
              (
                punchFilter ===
                  "punched-out" &&
                Boolean(
                  item.lastPunchOut
                )
              );

            return (
              matchesSearch &&
              matchesCompany &&
              matchesPunch
            );
          }
        );
    }, [
      employees,
      employeeAttendance,
      search,
      companyFilter,
      punchFilter,
      companies,
    ]);

  /* =======================================================
  STATS
  ======================================================= */

  const totalEmployees =
    employees.length;

  const presentEmployees =
    todayAttendance.filter(
      (item) =>
        item.status ===
        "Present"
    ).length;

  const absentEmployees =
    todayAttendance.filter(
      (item) =>
        item.status ===
        "Absent"
    ).length;

  const punchedOutEmployees =
    todayAttendance.filter(
      (item) =>
        Boolean(
          item.lastPunchOut
        )
    ).length;

  /* =======================================================
  OPEN DETAILS
  ======================================================= */

  async function openEmployeeDetails(
    employee: EmployeeInfo
  ) {
    try {
      setSelectedEmployee(
        employee
      );

      setSelectedAssignment(
        null
      );

      setSelectedShift(null);

      setMonthlyAttendance(
        null
      );

      setDetailsLoading(true);

      /* ================================================
      LOAD CURRENT ASSIGNMENT
      ================================================ */

      const assignment =
        await getEmployeeAssignment(
          employee.id ||
            employee.employeeId ||
            ""
        );

      if (assignment) {
        setSelectedAssignment(
          assignment as AssignmentInfo
        );

        /* ==============================================
        LOAD CURRENT ASSIGNED SHIFT
        ============================================== */

        if (
          (assignment as any)
            ?.companyId &&
          (assignment as any)
            ?.shiftId
        ) {
          try {
            const shifts =
              await getCompanyShifts(
                (assignment as any)
                  .companyId
              );

            const assignedShift =
              shifts.find(
                (shift: any) =>
                  shift.id ===
                  (assignment as any)
                    .shiftId
              );

            if (assignedShift) {
              setSelectedShift(
                assignedShift
              );
            }
          } catch (error) {
            console.error(
              "Failed to load assigned shift:",
              error
            );
          }
        }
      }
    } catch (error) {
      console.error(
        "Failed to load employee details:",
        error
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  /* =======================================================
  LOAD MONTHLY ATTENDANCE
  ======================================================= */

  async function loadMonthlyAttendance(
    employee: EmployeeInfo,
    year: number,
    month: number
  ) {
    try {
      setMonthlyLoading(true);

      const result =
        await getMonthlyAttendance(
          employee.id ||
            employee.employeeId ||
            "",
          year,
          month
        );

      setMonthlyAttendance(
        result
      );
    } catch (error) {
      console.error(
        "Failed to load monthly attendance:",
        error
      );

      setMonthlyAttendance(
        null
      );
    } finally {
      setMonthlyLoading(false);
    }
  }

  /* =======================================================
  LOAD MONTHLY WHEN EMPLOYEE OPENS
  ======================================================= */

  useEffect(() => {
    if (!selectedEmployee) {
      return;
    }

    loadMonthlyAttendance(
      selectedEmployee,
      monthlyYear,
      monthlyMonth
    );
  }, [
    selectedEmployee,
    monthlyYear,
    monthlyMonth,
  ]);

  /* =======================================================
  SELECTED TODAY RECORD
  ======================================================= */

  const selectedToday =
    useMemo(() => {
      if (!selectedEmployee) {
        return null;
      }

      return todayAttendance.find(
        (item) => {
          const employeeId =
            selectedEmployee.id ||
            selectedEmployee.employeeId;

          const itemId =
            item.employee.id ||
            item.employee.employeeId;

          return (
            employeeId ===
            itemId
          );
        }
      );
    }, [
      selectedEmployee,
      todayAttendance,
    ]);

  /* =======================================================
  MONTH NAME
  ======================================================= */

  const monthName =
    new Date(
      monthlyYear,
      monthlyMonth - 1,
      1
    ).toLocaleDateString(
      "en-IN",
      {
        month: "long",
        year: "numeric",
      }
    );

  /* =======================================================
  UI
  ======================================================= */

  return (
    <div className="space-y-6">

      {/* =================================================
      HEADER
      ================================================= */}

      <div>
        <h1 className="text-3xl font-bold text-white">
          Today's Attendance
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          View today's attendance across all companies
        </p>

        <p className="mt-2 text-xs font-medium text-cyan-400">
          {today}
        </p>
      </div>

      {/* =================================================
      STATS
      ================================================= */}

      <div className="grid gap-5 md:grid-cols-4">

        <StatCard
          label="Total Employees"
          value={totalEmployees}
          className="text-cyan-400"
        />

        <StatCard
          label="Present"
          value={presentEmployees}
          className="text-green-400"
        />

        <StatCard
          label="Absent"
          value={absentEmployees}
          className="text-red-400"
        />

        <StatCard
          label="Punched Out"
          value={punchedOutEmployees}
          className="text-orange-400"
        />

      </div>

      {/* =================================================
      FILTERS
      ================================================= */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <div className="grid gap-4 md:grid-cols-3">

          {/* SEARCH */}

          <input
            type="text"
            placeholder="Search employee, ID, company..."
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none placeholder:text-slate-500 focus:border-cyan-500"
          />

          {/* COMPANY */}

          <select
            value={companyFilter}
            onChange={(event) =>
              setCompanyFilter(
                event.target.value
              )
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
          >
            <option value="">
              All Companies
            </option>

            {companies.map(
              (company) => (
                <option
                  key={company.id}
                  value={
                    company.companyId
                  }
                >
                  {company.companyId}
                  {" - "}
                  {company.companyName}
                </option>
              )
            )}
          </select>

          {/* PUNCH FILTER */}

          <select
            value={punchFilter}
            onChange={(event) =>
              setPunchFilter(
                event.target.value
              )
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
          >
            <option value="">
              All Attendance
            </option>

            <option value="punched-in">
              Punched In
            </option>

            <option value="punched-out">
              Punched Out
            </option>
          </select>

        </div>

      </div>

      {/* =================================================
      TODAY TABLE
      ================================================= */}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        {loading ? (

          <div className="p-10 text-center text-slate-400">
            Loading today's attendance...
          </div>

        ) : todayAttendance.length ===
          0 ? (

          <div className="p-10 text-center">

            <p className="text-lg font-semibold text-white">
              No Employees Found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              No employees match the selected filters.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Employee
                  </th>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Employee ID
                  </th>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Company
                  </th>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Punch In
                  </th>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Punch Out
                  </th>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Working Time
                  </th>

                  <th className="px-4 py-3 text-sm font-semibold text-white">
                    Status
                  </th>

                  <th className="px-4 py-3 text-center text-sm font-semibold text-white">
                    Details
                  </th>

                </tr>

              </thead>

              <tbody>

                {todayAttendance.map(
                  (item) => {

                    const employee =
                      item.employee;

                    return (
                      <tr
                        key={
                          employee.id ||
                          employee.employeeId
                        }
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        {/* EMPLOYEE */}

                        <td className="px-4 py-4">

                          <p className="font-semibold text-white">
                            {
                              employee.fullName ||
                              "-"
                            }
                          </p>

                          {employee.designation && (
                            <p className="mt-1 text-xs text-slate-500">
                              {
                                employee.designation
                              }
                            </p>
                          )}

                        </td>

                        {/* EMPLOYEE ID */}

                        <td className="px-4 py-4">

                          <span className="font-mono text-sm font-semibold text-cyan-400">
                            {
                              employee.employeeId ||
                              "-"
                            }
                          </span>

                        </td>

                        {/* COMPANY */}

                        <td className="px-4 py-4">

                          <p className="font-mono text-sm font-semibold text-indigo-400">
                            {
                              employee.companyId ||
                              "-"
                            }
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              employee.companyName ||
                              getCompanyName(
                                employee.companyId
                              )
                            }
                          </p>

                        </td>

                        {/* PUNCH IN */}

                        <td className="px-4 py-4 text-sm text-slate-300">

                          {item.punchInTime ? (
                            <span className="font-semibold text-green-400">
                              {formatTime(
                                item.punchInTime
                              )}
                            </span>
                          ) : (
                            "-"
                          )}

                        </td>

                        {/* PUNCH OUT */}

                        <td className="px-4 py-4 text-sm text-slate-300">

                          {item.punchOutTime ? (
                            <span className="font-semibold text-orange-400">
                              {formatTime(
                                item.punchOutTime
                              )}
                            </span>
                          ) : (
                            "-"
                          )}

                        </td>

                        {/* WORKING */}

                        <td className="px-4 py-4">

                          <span className="text-sm font-semibold text-slate-200">
                            {formatMinutes(
                              item.workingMinutes
                            )}
                          </span>

                        </td>

                        {/* STATUS */}

                        <td className="px-4 py-4">

                          {item.status ===
                          "Present" ? (

                            <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-400">
                              Present
                            </span>

                          ) : (

                            <span className="rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-400">
                              Absent
                            </span>

                          )}

                        </td>

                        {/* DETAILS */}

                        <td className="px-4 py-4 text-center">

                          <button
                            type="button"
                            onClick={() =>
                              openEmployeeDetails(
                                employee
                              )
                            }
                            className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-cyan-700"
                          >
                            View Details
                          </button>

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
      DETAILS PANEL
      ================================================= */}

      {selectedEmployee && (

        <div className="fixed inset-0 z-50">

          {/* OVERLAY */}

          <button
            type="button"
            aria-label="Close details"
            onClick={() =>
              setSelectedEmployee(
                null
              )
            }
            className="absolute inset-0 h-full w-full cursor-default bg-black/60"
          />

          {/* PANEL */}

          <aside className="absolute right-0 top-0 flex h-full w-full max-w-3xl flex-col border-l border-slate-800 bg-slate-950 shadow-2xl">

            {/* HEADER */}

            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-5">

              <div>

                <h2 className="text-xl font-bold text-white">
                  Attendance Details
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Today's attendance and monthly attendance
                </p>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedEmployee(
                    null
                  )
                }
                className="rounded-lg bg-slate-800 px-3 py-2 text-lg text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                ✕
              </button>

            </div>

            {/* BODY */}

            <div className="flex-1 overflow-y-auto p-6">

              <div className="space-y-6">

                {/* =================================================
                EMPLOYEE
                ================================================= */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <h3 className="text-sm font-semibold uppercase tracking-wide text-cyan-400">
                    Employee
                  </h3>

                  <div className="mt-4 space-y-3">

                    <DetailRow
                      label="Name"
                      value={
                        selectedEmployee.fullName ||
                        "-"
                      }
                    />

                    <DetailRow
                      label="Employee ID"
                      value={
                        selectedEmployee.employeeId ||
                        "-"
                      }
                    />

                    <DetailRow
                      label="Email"
                      value={
                        selectedEmployee.email ||
                        "-"
                      }
                    />

                    <DetailRow
                      label="Phone"
                      value={
                        selectedEmployee.phone ||
                        "-"
                      }
                    />

                    <DetailRow
                      label="Department"
                      value={
                        selectedEmployee.department ||
                        "-"
                      }
                    />

                    <DetailRow
                      label="Designation"
                      value={
                        selectedEmployee.designation ||
                        "-"
                      }
                    />

                  </div>

                </div>

                {/* =================================================
                COMPANY
                ================================================= */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-400">
                    Company
                  </h3>

                  <div className="mt-4 space-y-3">

                    <DetailRow
                      label="Company ID"
                      value={
                        selectedEmployee.companyId ||
                        "-"
                      }
                    />

                    <DetailRow
                      label="Company Name"
                      value={
                        selectedEmployee.companyName ||
                        getCompanyName(
                          selectedEmployee.companyId
                        )
                      }
                    />

                  </div>

                </div>

                {/* =================================================
                ASSIGNMENT
                ================================================= */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <h3 className="text-sm font-semibold uppercase tracking-wide text-orange-400">
                    Current Assignment
                  </h3>

                  {detailsLoading ? (

                    <p className="mt-4 text-sm text-slate-500">
                      Loading assignment...
                    </p>

                  ) : (

                    <div className="mt-4 space-y-3">

                      <DetailRow
                        label="Site ID"
                        value={
                          selectedAssignment?.siteId ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Site Name"
                        value={
                          selectedAssignment?.siteName ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Site Address"
                        value={
                          selectedAssignment?.siteAddress ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Shift ID"
                        value={
                          selectedAssignment?.shiftId ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Shift Name"
                        value={
                          selectedShift?.shiftName ||
                          selectedShift?.name ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Shift Timing"
                        value={
                          selectedShift?.startTime &&
                          selectedShift?.endTime
                            ? `${selectedShift.startTime} - ${selectedShift.endTime}`
                            : "-"
                        }
                      />

                    </div>

                  )}

                </div>

                {/* =================================================
                TODAY
                ================================================= */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <div className="flex items-center justify-between">

                    <div>

                      <h3 className="text-sm font-semibold uppercase tracking-wide text-green-400">
                        Today's Attendance
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {today}
                      </p>

                    </div>

                    <span
                      className={
                        selectedToday?.status ===
                        "Present"
                          ? "rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-400"
                          : "rounded-full bg-red-500/20 px-3 py-1 text-xs font-semibold text-red-400"
                      }
                    >
                      {
                        selectedToday?.status ||
                        "Absent"
                      }
                    </span>

                  </div>

                  <div className="mt-5 grid gap-4 md:grid-cols-3">

                    <MiniStat
                      label="Punch In"
                      value={
                        selectedToday?.punchInTime
                          ? formatTime(
                              selectedToday.punchInTime
                            )
                          : "-"
                      }
                    />

                    <MiniStat
                      label="Punch Out"
                      value={
                        selectedToday?.punchOutTime
                          ? formatTime(
                              selectedToday.punchOutTime
                            )
                          : "-"
                      }
                    />

                    <MiniStat
                      label="Working Time"
                      value={formatMinutes(
                        selectedToday?.workingMinutes ||
                          0
                      )}
                    />

                  </div>

                </div>

                {/* =================================================
                TODAY'S ALL SESSIONS
                ================================================= */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <h3 className="text-sm font-semibold uppercase tracking-wide text-purple-400">
                    Today's Punch Sessions
                  </h3>

                  {selectedToday?.records
                    ?.length ? (

                    <div className="mt-4 space-y-3">

                      {selectedToday.records.map(
                        (record) => (
                          <div
                            key={
                              record.id
                            }
                            className="rounded-xl border border-slate-800 bg-slate-950 p-4"
                          >

                            <div className="flex items-center justify-between">

                              <div>

                                <span
                                  className={
                                    record.type ===
                                    "punch-in"
                                      ? "rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-400"
                                      : "rounded-full bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-400"
                                  }
                                >
                                  {
                                    record.type ===
                                    "punch-in"
                                      ? "Punch In"
                                      : "Punch Out"
                                  }
                                </span>

                                <p className="mt-2 text-sm font-semibold text-white">
                                  {formatDateTime(
                                    record.createdAt
                                  )}
                                </p>

                              </div>

                              <div className="text-right">

                                <p className="text-xs text-slate-500">
                                  Distance
                                </p>

                                <p className="text-sm font-semibold text-slate-300">
                                  {typeof record.distanceFromSite ===
                                  "number"
                                    ? `${record.distanceFromSite} m`
                                    : "-"}
                                </p>

                              </div>

                            </div>

                          </div>
                        )
                      )}

                    </div>

                  ) : (

                    <div className="mt-4 rounded-xl border border-dashed border-slate-700 p-5 text-center">

                      <p className="text-sm font-semibold text-slate-300">
                        No punch records today
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        This employee has not punched in or out today.
                      </p>

                    </div>

                  )}

                </div>

                {/* =================================================
                TODAY LOCATION DETAILS
                ================================================= */}

                {selectedToday?.records?.length ? (

                  <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                    <h3 className="text-sm font-semibold uppercase tracking-wide text-pink-400">
                      Today's Location & Geofence
                    </h3>

                    <div className="mt-4 space-y-3">

                      <DetailRow
                        label="Site Name"
                        value={
                          selectedToday.records[0]
                            .siteName ||
                          selectedAssignment?.siteName ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Site Address"
                        value={
                          selectedToday.records[0]
                            .siteAddress ||
                          selectedAssignment?.siteAddress ||
                          "-"
                        }
                      />

                      <DetailRow
                        label="Employee Latitude"
                        value={
                          typeof selectedToday.records[0]
                            .latitude ===
                          "number"
                            ? String(
                                selectedToday.records[0]
                                  .latitude
                              )
                            : "-"
                        }
                      />

                      <DetailRow
                        label="Employee Longitude"
                        value={
                          typeof selectedToday.records[0]
                            .longitude ===
                          "number"
                            ? String(
                                selectedToday.records[0]
                                  .longitude
                              )
                            : "-"
                        }
                      />

                      <DetailRow
                        label="Site Latitude"
                        value={
                          typeof selectedToday.records[0]
                            .siteLatitude ===
                          "number"
                            ? String(
                                selectedToday.records[0]
                                  .siteLatitude
                              )
                            : "-"
                        }
                      />

                      <DetailRow
                        label="Site Longitude"
                        value={
                          typeof selectedToday.records[0]
                            .siteLongitude ===
                          "number"
                            ? String(
                                selectedToday.records[0]
                                  .siteLongitude
                              )
                            : "-"
                        }
                      />

                      <DetailRow
                        label="Distance From Site"
                        value={
                          typeof selectedToday.records[0]
                            .distanceFromSite ===
                          "number"
                            ? `${selectedToday.records[0].distanceFromSite} m`
                            : "-"
                        }
                      />

                      <DetailRow
                        label="Geofence Radius"
                        value={
                          typeof selectedToday.records[0]
                            .geofenceRadius ===
                          "number"
                            ? `${selectedToday.records[0].geofenceRadius} m`
                            : "-"
                        }
                      />

                    </div>

                  </div>

                ) : null}

                {/* =================================================
                MONTHLY ATTENDANCE
                ================================================= */}

                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

                  <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                    <div>

                      <h3 className="text-sm font-semibold uppercase tracking-wide text-cyan-400">
                        Monthly Attendance
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        Existing monthly attendance calculation
                      </p>

                    </div>

                    <div className="flex gap-2">

                      <select
                        value={
                          monthlyMonth
                        }
                        onChange={(
                          event
                        ) =>
                          setMonthlyMonth(
                            Number(
                              event.target
                                .value
                            )
                          )
                        }
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                      >

                        {Array.from(
                          {
                            length: 12,
                          },
                          (
                            _,
                            index
                          ) => (
                            <option
                              key={
                                index +
                                1
                              }
                              value={
                                index +
                                1
                              }
                            >
                              {new Date(
                                2000,
                                index,
                                1
                              ).toLocaleDateString(
                                "en-IN",
                                {
                                  month:
                                    "short",
                                }
                              )}
                            </option>
                          )
                        )}

                      </select>

                      <select
                        value={
                          monthlyYear
                        }
                        onChange={(
                          event
                        ) =>
                          setMonthlyYear(
                            Number(
                              event.target
                                .value
                            )
                          )
                        }
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
                      >

                        {[
                          monthlyYear - 2,
                          monthlyYear - 1,
                          monthlyYear,
                          monthlyYear + 1,
                          monthlyYear + 2,
                        ].map(
                          (
                            year
                          ) => (
                            <option
                              key={
                                year
                              }
                              value={
                                year
                              }
                            >
                              {
                                year
                              }
                            </option>
                          )
                        )}

                      </select>

                    </div>

                  </div>

                  <div className="mt-5">

                    {monthlyLoading ? (

                      <div className="rounded-xl border border-slate-800 bg-slate-950 p-8 text-center text-sm text-slate-500">
                        Loading {monthName} attendance...
                      </div>

                    ) : !monthlyAttendance ? (

                      <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-500">
                        Monthly attendance is not available.
                      </div>

                    ) : (

                      <>

                        {/* SUMMARY */}

                        <div className="grid gap-3 md:grid-cols-5">

                          <MiniStat
                            label="Present"
                            value={String(
                              monthlyAttendance
                                .summary
                                ?.present ??
                                0
                            )}
                          />

                          <MiniStat
                            label="Absent"
                            value={String(
                              monthlyAttendance
                                .summary
                                ?.absent ??
                                0
                            )}
                          />

                          <MiniStat
                            label="Weekly Off"
                            value={String(
                              monthlyAttendance
                                .summary
                                ?.weeklyOff ??
                                0
                            )}
                          />

                          <MiniStat
                            label="Holiday"
                            value={String(
                              monthlyAttendance
                                .summary
                                ?.holiday ??
                                0
                            )}
                          />

                          <MiniStat
                            label="Working Hours"
                            value={
                              monthlyAttendance
                                .formattedTotalWorkingHours ||
                              formatMinutes(
                                monthlyAttendance
                                  .summary
                                  ?.totalWorkingMinutes ||
                                  0
                              )
                            }
                          />

                        </div>

                        {/* TABLE */}

                        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-800">

                          <table className="w-full text-left">

                            <thead className="bg-slate-800">

                              <tr>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Date
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Day
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Status
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Day Type
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  In
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Out
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Working
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Late
                                </th>

                                <th className="px-3 py-3 text-xs font-semibold text-white">
                                  Early
                                </th>

                              </tr>

                            </thead>

                            <tbody>

                              {monthlyAttendance.records?.map(
                                (
                                  record: any
                                ) => (

                                  <tr
                                    key={
                                      record.date
                                    }
                                    className="border-t border-slate-800"
                                  >

                                    <td className="px-3 py-3 text-xs text-slate-300">
                                      {
                                        record.date
                                      }
                                    </td>

                                    <td className="px-3 py-3 text-xs text-slate-400">
                                      {
                                        record.day
                                      }
                                    </td>

                                    <td className="px-3 py-3">

                                      <span
                                        className={
                                          record.status ===
                                          "Present"
                                            ? "rounded-full bg-green-500/20 px-2 py-1 text-[10px] font-semibold text-green-400"
                                            : record.status ===
                                              "Absent"
                                            ? "rounded-full bg-red-500/20 px-2 py-1 text-[10px] font-semibold text-red-400"
                                            : record.status ===
                                              "Holiday"
                                            ? "rounded-full bg-purple-500/20 px-2 py-1 text-[10px] font-semibold text-purple-400"
                                            : "rounded-full bg-orange-500/20 px-2 py-1 text-[10px] font-semibold text-orange-400"
                                        }
                                      >
                                        {
                                          record.status
                                        }
                                      </span>

                                    </td>

                                    <td className="px-3 py-3 text-xs text-slate-400">
                                      {
                                        record.dayType ||
                                        "-"
                                      }
                                    </td>

                                    <td className="px-3 py-3 text-xs text-slate-300">
                                      {record.firstPunchIn
                                        ? formatTime(
                                            record.firstPunchIn
                                          )
                                        : "-"}
                                    </td>

                                    <td className="px-3 py-3 text-xs text-slate-300">
                                      {record.lastPunchOut
                                        ? formatTime(
                                            record.lastPunchOut
                                          )
                                        : "-"}
                                    </td>

                                    <td className="px-3 py-3 text-xs font-semibold text-slate-200">
                                      {formatMinutes(
                                        record.workingMinutes ||
                                          0
                                      )}
                                    </td>

                                    <td className="px-3 py-3 text-xs text-yellow-400">
                                      {record.lateMinutes ||
                                        0}
                                      m
                                    </td>

                                    <td className="px-3 py-3 text-xs text-orange-400">
                                      {record.earlyMinutes ||
                                        0}
                                      m
                                    </td>

                                  </tr>

                                )
                              )}

                            </tbody>

                          </table>

                        </div>

                      </>

                    )}

                  </div>

                </div>

              </div>

            </div>

            {/* FOOTER */}

            <div className="border-t border-slate-800 p-5">

              <button
                type="button"
                onClick={() =>
                  setSelectedEmployee(
                    null
                  )
                }
                className="w-full rounded-xl bg-slate-800 py-3 font-semibold text-white transition hover:bg-slate-700"
              >
                Close Details
              </button>

            </div>

          </aside>

        </div>

      )}

    </div>
  );
}

/* =========================================================
STAT CARD
========================================================= */

function StatCard({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

      <p className="text-sm text-slate-400">
        {label}
      </p>

      <h2
        className={`mt-2 text-3xl font-bold ${className}`}
      >
        {value}
      </h2>

    </div>
  );
}

/* =========================================================
MINI STAT
========================================================= */

function MiniStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-lg font-bold text-slate-200">
        {value}
      </p>

    </div>
  );
}