"use client";

import EmployeeDailyAttendanceDetails from "@/components/admin/attendance/EmployeeDailyAttendanceDetails";
import * as XLSX from "xlsx";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";

import {
  getEmployeesByCompany,
} from "@/services/employeeService";

import {
  getEmployeeAssignment,
} from "@/services/employeeAssignmentService";

import {
  getCompanyShifts,
} from "@/services/shiftService";

import {
  getMonthlyAttendance,
} from "@/services/monthlyAttendanceService";

interface AdminAttendanceProps {
  companyId?: string;
  isSuperAdmin?: boolean;
}

export default function AdminAttendance({
  companyId: propCompanyId,
  isSuperAdmin = false,
}: AdminAttendanceProps) {
  const { employee: admin } = useAuth();

  /*
   * =========================================================
   * COMPANY ID
   * =========================================================
   *
   * Super Admin:
   * companyId comes from the route/page prop.
   *
   * Company Admin:
   * companyId comes from the logged-in admin.
   *
   * Existing attendance functionality remains unchanged.
   */
  const companyId =
    isSuperAdmin && propCompanyId
      ? propCompanyId
      : admin?.companyId;

  const currentDate = new Date();

  const [dailyDetails, setDailyDetails] =
    useState<{
      employeeId: string;
      employeeName: string;
      date: string;
    } | null>(null);

  const [year, setYear] =
    useState(currentDate.getFullYear());

  const [month, setMonth] =
    useState(currentDate.getMonth() + 1);

  const [employees, setEmployees] =
    useState<any[]>([]);

  const [selectedEmployeeId, setSelectedEmployeeId] =
    useState("");

  const [records, setRecords] =
    useState<any[]>([]);

  const [summary, setSummary] =
    useState<any>(null);

  const [loadingEmployees, setLoadingEmployees] =
    useState(true);

  const [loadingAttendance, setLoadingAttendance] =
    useState(false);

  const [search, setSearch] =
    useState("");

  /*
   * =========================================================
   * LOAD EMPLOYEES
   * =========================================================
   */

  useEffect(() => {
    if (!companyId) {
      return;
    }

    loadEmployees();
  }, [companyId]);

  async function loadEmployees() {
    try {
      setLoadingEmployees(true);

      if (!companyId) {
        return;
      }

      const data =
        await getEmployeesByCompany(
          companyId
        );

      const activeEmployees =
        data.filter(
          (item: any) =>
            item.status === "Active"
        );

      setEmployees(
        activeEmployees
      );

      if (
        activeEmployees.length > 0
      ) {
        const firstEmployeeId =
          activeEmployees[0]?.id;

        if (firstEmployeeId) {
          setSelectedEmployeeId(
            firstEmployeeId
          );
        }
      }
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load employees"
      );
    } finally {
      setLoadingEmployees(false);
    }
  }

  /*
   * =========================================================
   * LOAD MONTHLY ATTENDANCE
   * =========================================================
   */

  useEffect(() => {
    if (!selectedEmployeeId) {
      return;
    }

    loadMonthlyAttendance();
  }, [
    selectedEmployeeId,
    year,
    month,
  ]);

  async function loadMonthlyAttendance() {
    try {
      setLoadingAttendance(true);

      const assignment =
        (await getEmployeeAssignment(
          selectedEmployeeId
        )) as any;

      let selectedShift = null;

      if (
        assignment?.shiftId &&
        assignment?.companyId
      ) {
        const companyShifts =
          await getCompanyShifts(
            assignment.companyId
          );

        selectedShift =
          companyShifts.find(
            (item: any) =>
              item.id ===
              assignment.shiftId
          );
      }

      const result =
        await getMonthlyAttendance(
          selectedEmployeeId,
          year,
          month,
          selectedShift
        );

      setRecords(
        result.records || []
      );

      setSummary(
        result.summary || null
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load monthly attendance"
      );

      setRecords([]);
      setSummary(null);
    } finally {
      setLoadingAttendance(false);
    }
  }

  /*
   * =========================================================
   * FILTER EMPLOYEES
   * =========================================================
   */

  const filteredEmployees =
    useMemo(() => {
      const value =
        search
          .trim()
          .toLowerCase();

      if (!value) {
        return employees;
      }

      return employees.filter(
        (item: any) =>
          item.fullName
            ?.toLowerCase()
            .includes(value) ||
          item.employeeId
            ?.toLowerCase()
            .includes(value) ||
          item.email
            ?.toLowerCase()
            .includes(value)
      );
    }, [
      employees,
      search,
    ]);

  /*
   * =========================================================
   * FORMAT TIME
   * =========================================================
   */

  function formatTime(
    value: any
  ) {
    if (!value) {
      return "-";
    }

    let date: Date;

    if (
      value?.toDate &&
      typeof value.toDate === "function"
    ) {
      date = value.toDate();
    } else if (
      value instanceof Date
    ) {
      date = value;
    } else {
      date = new Date(value);
    }

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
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

  /*
   * =========================================================
   * FORMAT WORKING MINUTES
   * =========================================================
   */

  function formatWorkingMinutes(
    minutes: number
  ) {
    if (!minutes) {
      return "0h 0m";
    }

    const hours =
      Math.floor(
        minutes / 60
      );

    const remaining =
      minutes % 60;

    return `${hours}h ${remaining}m`;
  }

  /*
   * =========================================================
   * FORMAT MINUTES
   * =========================================================
   */

  function formatMinutes(
    minutes: number
  ) {
    if (!minutes) {
      return "-";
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

  /*
   * =========================================================
   * SELECTED EMPLOYEE
   * =========================================================
   */

  const selectedEmployee =
    employees.find(
      (item: any) =>
        item.id ===
        selectedEmployeeId
    );

  /*
   * =========================================================
   * MONTH NAME
   * =========================================================
   */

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

  /*
   * =========================================================
   * EXPORT ATTENDANCE EXCEL
   * =========================================================
   */

  function exportAttendanceExcel() {
    if (!selectedEmployee) {
      toast.error(
        "Please select an employee"
      );

      return;
    }

    if (!records.length) {
      toast.error(
        "No attendance records to export"
      );

      return;
    }

    const employeeName =
      selectedEmployee.fullName ||
      "Employee";

    const employeeId =
      selectedEmployee.employeeId ||
      "-";

    /*
     * ==========================================
     * ATTENDANCE SHEET
     * ==========================================
     */

    const attendanceData =
      records.map(
        (record: any) => ({
          Date:
            record.date || "-",

          Day:
            record.day || "-",

          Status:
            record.status || "-",

          "First Punch In":
            formatTime(
              record.firstPunchIn
            ),

          "Last Punch Out":
            formatTime(
              record.lastPunchOut
            ),

          "Working Hours":
            formatWorkingMinutes(
              record.workingMinutes ||
                0
            ),

          Late:
            record.lateMinutes > 0
              ? formatMinutes(
                  record.lateMinutes
                )
              : "-",

          Early:
            record.earlyMinutes > 0
              ? formatMinutes(
                  record.earlyMinutes
                )
              : "-",
        })
      );

    const attendanceSheet =
      XLSX.utils.json_to_sheet(
        attendanceData
      );

    attendanceSheet["!cols"] = [
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
      { wch: 20 },
      { wch: 20 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
    ];

    /*
     * ==========================================
     * SUMMARY SHEET
     * ==========================================
     */

    const summaryData = [
      {
        "Employee Name":
          employeeName,

        "Employee ID":
          employeeId,

        Month:
          `${monthName} ${year}`,

        Present:
          summary?.present || 0,

        Absent:
          summary?.absent || 0,

        "Weekly Off":
          summary?.weeklyOff || 0,

        Holiday:
          summary?.holiday || 0,

        "Total Working Hours":
          formatWorkingMinutes(
            summary?.totalWorkingMinutes ||
              0
          ),

        "Total Late":
          formatMinutes(
            summary?.totalLateMinutes ||
              0
          ),

        "Total Early":
          formatMinutes(
            summary?.totalEarlyMinutes ||
              0
          ),
      },
    ];

    const summarySheet =
      XLSX.utils.json_to_sheet(
        summaryData
      );

    summarySheet["!cols"] = [
      { wch: 25 },
      { wch: 18 },
      { wch: 20 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
    ];

    /*
     * ==========================================
     * CREATE WORKBOOK
     * ==========================================
     */

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      attendanceSheet,
      "Monthly Attendance"
    );

    XLSX.utils.book_append_sheet(
      workbook,
      summarySheet,
      "Summary"
    );

    /*
     * ==========================================
     * FILE NAME
     * ==========================================
     */

    const safeEmployeeName =
      employeeName.replace(
        /[^a-zA-Z0-9]/g,
        "_"
      );

    const fileName =
      `${safeEmployeeName}_Attendance_${monthName}_${year}.xlsx`;

    /*
     * ==========================================
     * DOWNLOAD
     * ==========================================
     */

    XLSX.writeFile(
      workbook,
      fileName
    );

    toast.success(
      "Excel attendance report exported"
    );
  }

  /*
   * =========================================================
   * STATUS CLASS
   * =========================================================
   */

  function getStatusClass(
    status: string
  ) {
    switch (status) {
      case "Present":
        return "bg-green-600/20 text-green-400 border-green-900";

      case "Absent":
        return "bg-red-600/20 text-red-400 border-red-900";

      case "Weekly Off":
        return "bg-yellow-600/20 text-yellow-400 border-yellow-900";

      case "Holiday":
        return "bg-cyan-600/20 text-cyan-400 border-cyan-900";

      default:
        return "bg-slate-800 text-slate-400 border-slate-700";
    }
  }

  /*
   * =========================================================
   * LOADING EMPLOYEES
   * =========================================================
   */

  if (loadingEmployees) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="rounded-2xl bg-slate-900 px-8 py-6 text-center">
          <p className="text-cyan-400">
            Loading employees...
          </p>
        </div>
      </div>
    );
  }

  /*
   * =========================================================
   * MAIN UI
   * =========================================================
   */

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

          <div>

            <h1 className="text-2xl font-bold text-white">
              Monthly Attendance
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              View employee attendance,
              working hours, late and early
              records.
            </p>

          </div>

          {/* Month */}

          <div className="flex items-center gap-2">

            <button
              type="button"
              onClick={() => {
                if (month === 1) {
                  setMonth(12);

                  setYear(
                    year - 1
                  );
                } else {
                  setMonth(
                    month - 1
                  );
                }
              }}
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700"
            >
              ←
            </button>

            <div className="min-w-[150px] rounded-xl bg-slate-800 px-5 py-2 text-center font-semibold text-white">
              {monthName} {year}
            </div>

            <button
              type="button"
              onClick={() => {
                if (month === 12) {
                  setMonth(1);

                  setYear(
                    year + 1
                  );
                } else {
                  setMonth(
                    month + 1
                  );
                }
              }}
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 hover:bg-slate-700"
            >
              →
            </button>

          </div>

        </div>

      </div>

      {/* Employee Selection */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">

          <div>

            <label className="mb-2 block text-sm text-slate-400">
              Search Employee
            </label>

            <input
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
              placeholder="Name, employee ID or email"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />

          </div>

          <div>

            <label className="mb-2 block text-sm text-slate-400">
              Select Employee
            </label>

            <select
              value={selectedEmployeeId}
              onChange={(e) =>
                setSelectedEmployeeId(
                  e.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            >

              <option value="">
                Select Employee
              </option>

              {filteredEmployees.map(
                (item: any) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.fullName} —{" "}
                    {item.employeeId}
                  </option>
                )
              )}

            </select>

          </div>

        </div>

      </div>

      {/* Employee Information */}

      {selectedEmployee && (
        <div className="rounded-2xl bg-slate-900 p-6">

          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">

            <div>

              <h2 className="text-xl font-bold text-white">
                {selectedEmployee.fullName}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                {selectedEmployee.employeeId}
                {" • "}
                {selectedEmployee.department ||
                  "-"}
              </p>

            </div>

            <div className="text-sm text-slate-400">
              {selectedEmployee.designation ||
                "-"}
            </div>

          </div>

        </div>
      )}

      {/* Summary */}

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">

          <SummaryCard
            title="Present"
            value={summary.present}
            className="text-green-400"
          />

          <SummaryCard
            title="Absent"
            value={summary.absent}
            className="text-red-400"
          />

          <SummaryCard
            title="Weekly Off"
            value={summary.weeklyOff}
            className="text-yellow-400"
          />

          <SummaryCard
            title="Holiday"
            value={summary.holiday}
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

      {/* Total Working Hours */}

      {summary && (
        <div className="rounded-2xl border border-cyan-900 bg-cyan-950/20 p-5">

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

      {/* Monthly Table */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>

            <h2 className="text-xl font-bold text-white">
              Attendance Record
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {monthName} {year}
            </p>

          </div>

          <div className="flex items-center gap-3">

            {loadingAttendance && (
              <span className="text-sm text-cyan-400">
                Loading...
              </span>
            )}

            <button
              type="button"
              onClick={
                exportAttendanceExcel
              }
              disabled={
                loadingAttendance ||
                records.length === 0 ||
                !selectedEmployee
              }
              className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Export Excel
            </button>

          </div>

        </div>

        {loadingAttendance ? (
          <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
            Loading monthly attendance...
          </div>
        ) : records.length === 0 ? (
          <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
            No attendance data found.
          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[1100px] border-collapse">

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
                    record: any
                  ) => (
                    <tr
                      key={record.date}
                      className="border-b border-slate-800 transition hover:bg-slate-800/50"
                    >

                      <td className="px-4 py-4 font-medium text-white">
                        {record.date}
                      </td>

                      <td className="px-4 py-4 text-slate-400">
                        {record.day}
                      </td>

                      <td className="px-4 py-4">

                        <span
                          className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
                            record.status
                          )}`}
                        >
                          {record.dayType === "Weekly Off" && record.status === "Present"
  ? "Weekly Off + Present"
  : record.dayType === "Holiday" && record.status === "Present"
    ? "Holiday + Present"
    : record.status}
                        </span>

                      </td>

                      <td className="px-4 py-4 text-green-400">
                        {formatTime(
                          record.firstPunchIn
                        )}
                      </td>

                      <td className="px-4 py-4 text-red-400">
                        {formatTime(
                          record.lastPunchOut
                        )}
                      </td>

                      <td className="px-4 py-4 font-semibold text-cyan-400">
                        {formatWorkingMinutes(
                          record.workingMinutes
                        )}
                      </td>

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

                      <td className="px-4 py-4">

                        <button
                          type="button"
                          onClick={() => {
                            if (
                              !selectedEmployee
                            ) {
                              return;
                            }

                            setDailyDetails({
                              employeeId:
                                selectedEmployeeId,

                              employeeName:
                                selectedEmployee.fullName,

                              date:
                                record.date,
                            });
                          }}
                          className="rounded-lg bg-cyan-600 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
                        >
                          View
                        </button>

                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* Daily Attendance Details Modal */}

      {dailyDetails && (
        <EmployeeDailyAttendanceDetails
          employeeId={
            dailyDetails.employeeId
          }
          employeeName={
            dailyDetails.employeeName
          }
          date={
            dailyDetails.date
          }
          onClose={() =>
            setDailyDetails(null)
          }
        />
      )}

    </div>
  );
}

/*
 * =========================================================
 * SUMMARY CARD
 * =========================================================
 */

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