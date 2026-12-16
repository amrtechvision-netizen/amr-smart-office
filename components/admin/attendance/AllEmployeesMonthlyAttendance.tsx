"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import * as XLSX from "xlsx";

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

import EmployeeMonthlyAttendanceDetails from "./EmployeeMonthlyAttendanceDetails";

interface EmployeeSummary {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  department: string;

  joiningDate: string;

  present: number;
  absent: number;
  weeklyOff: number;
  holiday: number;

  totalWorkingMinutes: number;

  totalLateMinutes: number;
  totalEarlyMinutes: number;
}

interface AllEmployeesMonthlyAttendanceProps {
  companyId?: string;
}

export default function AllEmployeesMonthlyAttendance({
  companyId: propCompanyId,
}: AllEmployeesMonthlyAttendanceProps) {
  const { employee: admin } = useAuth();

  /*
   * =========================================================
   * COMPANY ID
   * =========================================================
   *
   * Super Admin:
   * companyId comes from parent/route.
   *
   * Company Admin:
   * companyId comes from logged-in admin.
   *
   * Parent companyId gets priority.
   * =========================================================
   */

  const companyId =
    propCompanyId ||
    admin?.companyId ||
    "";

  /*
   * =========================================================
   * CURRENT DATE
   * =========================================================
   *
   * Attendance future date tak nahi dikhni chahiye.
   *
   * Example:
   * Current month = August 2026
   *
   * September 2026 select nahi ho sakta.
   * =========================================================
   */

  const currentDate = new Date();

  const currentYear =
    currentDate.getFullYear();

  const currentMonth =
    currentDate.getMonth() + 1;

  /*
   * =========================================================
   * MONTH STATE
   * =========================================================
   */

  const [year, setYear] =
    useState(currentYear);

  const [month, setMonth] =
    useState(currentMonth);

  /*
   * =========================================================
   * DATA STATE
   * =========================================================
   */

  const [employees, setEmployees] =
    useState<any[]>([]);

  const [summaries, setSummaries] =
    useState<EmployeeSummary[]>([]);

  const [loadingEmployees, setLoadingEmployees] =
    useState(true);

  const [loadingReport, setLoadingReport] =
    useState(false);

  const [search, setSearch] =
    useState("");

  const [selectedEmployee, setSelectedEmployee] =
    useState<EmployeeSummary | null>(null);

  /*
   * =========================================================
   * CHECK FUTURE MONTH
   * =========================================================
   */

  function isFutureMonth(
    selectedYear: number,
    selectedMonth: number
  ) {
    if (
      selectedYear > currentYear
    ) {
      return true;
    }

    if (
      selectedYear === currentYear &&
      selectedMonth > currentMonth
    ) {
      return true;
    }

    return false;
  }

  /*
   * =========================================================
   * MONTH VALUE
   * =========================================================
   *
   * YYYYMM format.
   *
   * Example:
   * August 2026 = 202608
   * July 2026   = 202607
   *
   * Isse joining month compare karna easy hai.
   * =========================================================
   */

  function getMonthValue(
    date: string
  ) {
    if (!date) {
      return null;
    }

    const match =
      date.match(
        /^(\d{4})-(\d{2})/
      );

    if (!match) {
      return null;
    }

    const parsedYear =
      Number(match[1]);

    const parsedMonth =
      Number(match[2]);

    if (
      !Number.isInteger(
        parsedYear
      ) ||
      !Number.isInteger(
        parsedMonth
      ) ||
      parsedMonth < 1 ||
      parsedMonth > 12
    ) {
      return null;
    }

    return (
      parsedYear * 100 +
      parsedMonth
    );
  }

  /*
   * =========================================================
   * EMPLOYEE JOINING MONTH CHECK
   * =========================================================
   *
   * Employee joining date:
   *
   * 2026-08-15
   *
   * July 2026:
   * blocked
   *
   * August 2026:
   * allowed
   *
   * September 2026:
   * blocked because future.
   * =========================================================
   */

  function canShowEmployeeForMonth(
    employee: any
  ) {
    const joiningDate =
      employee?.joiningDate;

    /*
     * Agar joining date missing hai,
     * existing employee ko hide nahi karenge.
     *
     * Lekin normally joiningDate required hai.
     */

    if (!joiningDate) {
      return true;
    }

    const joiningMonthValue =
      getMonthValue(
        String(joiningDate)
      );

    if (
      joiningMonthValue === null
    ) {
      return true;
    }

    const selectedMonthValue =
      year * 100 + month;

    return (
      selectedMonthValue >=
      joiningMonthValue
    );
  }

  /*
   * =========================================================
   * LOAD EMPLOYEES
   * =========================================================
   */

  useEffect(() => {
    if (!companyId) {
      setEmployees([]);
      setLoadingEmployees(false);
      return;
    }

    loadEmployees();
  }, [companyId]);

  /*
   * =========================================================
   * LOAD MONTHLY REPORT
   * =========================================================
   */

  useEffect(() => {
    if (
      !companyId ||
      employees.length === 0
    ) {
      setSummaries([]);
      return;
    }

    /*
     * Safety:
     * Future month kabhi load nahi hoga.
     */

    if (
      isFutureMonth(
        year,
        month
      )
    ) {
      setSummaries([]);
      return;
    }

    loadAllEmployeesReport();
  }, [
    companyId,
    employees,
    year,
    month,
  ]);

  /*
   * =========================================================
   * CLEAR SELECTED EMPLOYEE WHEN MONTH CHANGES
   * =========================================================
   *
   * Agar month change ho gaya,
   * old employee details modal ko close kar do.
   * =========================================================
   */

  useEffect(() => {
    setSelectedEmployee(null);
  }, [
    year,
    month,
  ]);

  /*
   * =========================================================
   * LOAD EMPLOYEES
   * =========================================================
   */

  async function loadEmployees() {
    try {
      setLoadingEmployees(true);

      if (!companyId) {
        setEmployees([]);
        return;
      }

      const data =
        await getEmployeesByCompany(
          companyId
        );

      /*
       * Sirf valid employee records.
       *
       * IMPORTANT:
       * employee.id hona mandatory hai.
       */

      const activeEmployees =
        data.filter(
          (item: any) =>
            item?.status === "Active" &&
            Boolean(item?.id)
        );

      setEmployees(
        activeEmployees
      );
    } catch (error) {
      console.error(
        "Failed to load employees:",
        error
      );

      toast.error(
        "Failed to load employees"
      );

      setEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  }

  /*
   * =========================================================
   * LOAD ALL EMPLOYEE MONTHLY REPORT
   * =========================================================
   */

  async function loadAllEmployeesReport() {
    try {
      setLoadingReport(true);

      /*
       * Future month safety.
       */

      if (
        isFutureMonth(
          year,
          month
        )
      ) {
        setSummaries([]);
        return;
      }

      const results =
        await Promise.all(
          employees.map(
            async (
              employee: any
            ) => {
              try {
                /*
                 * =================================================
                 * EMPLOYEE ID VALIDATION
                 * =================================================
                 */

                const employeeId =
                  typeof employee?.id ===
                  "string"
                    ? employee.id.trim()
                    : "";

                if (!employeeId) {
                  console.error(
                    "Employee ID missing:",
                    employee
                  );

                  return null;
                }

                /*
                 * =================================================
                 * JOINING DATE
                 * =================================================
                 */

                const joiningDate =
                  employee?.joiningDate
                    ? String(
                        employee.joiningDate
                      )
                    : "";

                /*
                 * Employee joining month se
                 * pehle attendance nahi dikhani.
                 */

                if (
                  !canShowEmployeeForMonth(
                    employee
                  )
                ) {
                  return null;
                }

                /*
                 * =================================================
                 * EMPLOYEE ASSIGNMENT
                 * =================================================
                 */

                const assignment =
                  (await getEmployeeAssignment(
                    employeeId
                  )) as any;

                /*
                 * =================================================
                 * EMPLOYEE SHIFT
                 * =================================================
                 */

                let selectedShift: any =
                  null;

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
                        item?.id ===
                        assignment.shiftId
                    ) || null;
                }

                /*
                 * =================================================
                 * MONTHLY ATTENDANCE
                 * =================================================
                 *
                 * Employee assignment ka current
                 * shift source of truth hai.
                 * =================================================
                 */

                const result =
                  await getMonthlyAttendance(
                    employeeId,
                    year,
                    month,
                    selectedShift
                  );

                const summary =
                  result?.summary || {};

                /*
                 * =================================================
                 * EMPLOYEE NAME
                 * =================================================
                 */

                const fullName =
                  employee?.fullName ||
                  `${employee?.firstName || ""} ${
                    employee?.lastName || ""
                  }`.trim() ||
                  "-";

                /*
                 * =================================================
                 * EMPLOYEE CODE
                 * =================================================
                 */

                const employeeCode =
                  employee?.employeeId ||
                  employee?.employeeCode ||
                  "-";

                /*
                 * =================================================
                 * RETURN SUMMARY
                 * =================================================
                 */

                return {
                  employeeId,

                  employeeCode,

                  employeeName:
                    fullName,

                  department:
                    employee?.department ||
                    "-",

                  joiningDate,

                  present:
                    Number(
                      summary?.present || 0
                    ),

                  absent:
                    Number(
                      summary?.absent || 0
                    ),

                  weeklyOff:
                    Number(
                      summary?.weeklyOff ||
                        0
                    ),

                  holiday:
                    Number(
                      summary?.holiday || 0
                    ),

                  totalWorkingMinutes:
                    Number(
                      summary?.totalWorkingMinutes ||
                        0
                    ),

                  totalLateMinutes:
                    Number(
                      summary?.totalLateMinutes ||
                        0
                    ),

                  totalEarlyMinutes:
                    Number(
                      summary?.totalEarlyMinutes ||
                        0
                    ),
                };
              } catch (error) {
                console.error(
                  `Failed attendance for employee ${employee?.id}:`,
                  error
                );

                /*
                 * Agar employee ID valid hai aur
                 * report fail hoti hai to zero summary
                 * return karenge.
                 */

                const employeeId =
                  typeof employee?.id ===
                  "string"
                    ? employee.id.trim()
                    : "";

                if (!employeeId) {
                  return null;
                }

                /*
                 * Joining month se pehle
                 * employee ko report me nahi rakhna.
                 */

                if (
                  !canShowEmployeeForMonth(
                    employee
                  )
                ) {
                  return null;
                }

                return {
                  employeeId,

                  employeeCode:
                    employee?.employeeId ||
                    employee?.employeeCode ||
                    "-",

                  employeeName:
                    employee?.fullName ||
                    `${employee?.firstName || ""} ${
                      employee?.lastName || ""
                    }`.trim() ||
                    "-",

                  department:
                    employee?.department ||
                    "-",

                  joiningDate:
                    employee?.joiningDate
                      ? String(
                          employee.joiningDate
                        )
                      : "",

                  present: 0,

                  absent: 0,

                  weeklyOff: 0,

                  holiday: 0,

                  totalWorkingMinutes:
                    0,

                  totalLateMinutes:
                    0,

                  totalEarlyMinutes:
                    0,
                };
              }
            }
          )
        );

      /*
       * =========================================================
       * REMOVE NULL / INVALID EMPLOYEES
       * =========================================================
       */

      const validResults =
        results.filter(
          (
            item
          ): item is EmployeeSummary =>
            Boolean(
              item &&
              item.employeeId
            )
        );

      setSummaries(
        validResults
      );
    } catch (error) {
      console.error(
        "Failed to load monthly report:",
        error
      );

      toast.error(
        "Failed to load monthly report"
      );

      setSummaries([]);
    } finally {
      setLoadingReport(false);
    }
  }

  /*
   * =========================================================
   * SEARCH
   * =========================================================
   */

  const filteredSummaries =
    useMemo(() => {
      const value =
        search
          .trim()
          .toLowerCase();

      if (!value) {
        return summaries;
      }

      return summaries.filter(
        (item) =>
          item.employeeName
            .toLowerCase()
            .includes(value) ||
          item.employeeCode
            .toLowerCase()
            .includes(value) ||
          item.department
            .toLowerCase()
            .includes(value)
      );
    }, [
      summaries,
      search,
    ]);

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
   * FORMAT MINUTES
   * =========================================================
   */

  function formatMinutes(
    minutes: number
  ) {
    const safeMinutes =
      Number(minutes) || 0;

    if (
      safeMinutes <= 0
    ) {
      return "0h 0m";
    }

    const hours =
      Math.floor(
        safeMinutes / 60
      );

    const remaining =
      safeMinutes % 60;

    return `${hours}h ${remaining}m`;
  }

  /*
   * =========================================================
   * PREVIOUS MONTH
   * =========================================================
   */

  function changePreviousMonth() {
    /*
     * Previous month is always allowed
     * at UI level.
     *
     * Employee joining date ke basis par
     * individual employee automatically hide hoga.
     */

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
  }

  /*
   * =========================================================
   * CHECK NEXT MONTH DISABLED
   * =========================================================
   */

  const nextMonthDisabled =
    isFutureMonth(
      month === 12
        ? year + 1
        : year,
      month === 12
        ? 1
        : month + 1
    );

  /*
   * =========================================================
   * NEXT MONTH
   * =========================================================
   */

  function changeNextMonth() {
    const nextYear =
      month === 12
        ? year + 1
        : year;

    const nextMonth =
      month === 12
        ? 1
        : month + 1;

    /*
     * Current date se aage
     * attendance allowed nahi.
     */

    if (
      isFutureMonth(
        nextYear,
        nextMonth
      )
    ) {
      toast.error(
        "Future month attendance is not available"
      );

      return;
    }

    setYear(
      nextYear
    );

    setMonth(
      nextMonth
    );
  }

  /*
   * =========================================================
   * EXPORT EXCEL
   * =========================================================
   */

  function exportAllEmployeesExcel() {
    if (
      !filteredSummaries.length
    ) {
      toast.error(
        "No employee attendance data to export"
      );

      return;
    }

    const reportData =
      filteredSummaries.map(
        (item) => ({
          "Employee Name":
            item.employeeName,

          "Employee ID":
            item.employeeCode,

          Department:
            item.department,

          "Joining Date":
            item.joiningDate ||
            "-",

          Present:
            item.present,

          Absent:
            item.absent,

          "Weekly Off":
            item.weeklyOff,

          Holiday:
            item.holiday,

          "Working Hours":
            formatMinutes(
              item.totalWorkingMinutes
            ),

          Late:
            formatMinutes(
              item.totalLateMinutes
            ),

          Early:
            formatMinutes(
              item.totalEarlyMinutes
            ),
        })
      );

    const worksheet =
      XLSX.utils.json_to_sheet(
        reportData
      );

    worksheet["!cols"] = [
      { wch: 28 },
      { wch: 18 },
      { wch: 22 },
      { wch: 16 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 20 },
      { wch: 16 },
      { wch: 16 },
    ];

    const workbook =
      XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Monthly Attendance"
    );

    const summaryRows = [
      {
        Month:
          `${monthName} ${year}`,

        Employees:
          filteredSummaries.length,

        Present:
          filteredSummaries.reduce(
            (
              total,
              item
            ) =>
              total +
              item.present,
            0
          ),

        Absent:
          filteredSummaries.reduce(
            (
              total,
              item
            ) =>
              total +
              item.absent,
            0
          ),

        "Weekly Off":
          filteredSummaries.reduce(
            (
              total,
              item
            ) =>
              total +
              item.weeklyOff,
            0
          ),

        Holiday:
          filteredSummaries.reduce(
            (
              total,
              item
            ) =>
              total +
              item.holiday,
            0
          ),

        "Total Working Hours":
          formatMinutes(
            filteredSummaries.reduce(
              (
                total,
                item
              ) =>
                total +
                item.totalWorkingMinutes,
              0
            )
          ),

        "Total Late":
          formatMinutes(
            filteredSummaries.reduce(
              (
                total,
                item
              ) =>
                total +
                item.totalLateMinutes,
              0
            )
          ),

        "Total Early":
          formatMinutes(
            filteredSummaries.reduce(
              (
                total,
                item
              ) =>
                total +
                item.totalEarlyMinutes,
              0
            )
          ),
      },
    ];

    const summarySheet =
      XLSX.utils.json_to_sheet(
        summaryRows
      );

    summarySheet["!cols"] = [
      { wch: 20 },
      { wch: 14 },
      { wch: 12 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      summarySheet,
      "Summary"
    );

    XLSX.writeFile(
      workbook,
      `All_Employees_Attendance_${monthName}_${year}.xlsx`
    );

    toast.success(
      "All employees Excel report exported"
    );
  }

  /*
   * =========================================================
   * NO COMPANY
   * =========================================================
   */

  if (!companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6">
        <h2 className="text-xl font-bold text-white">
          Company ID is missing.
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          Attendance cannot be loaded without a company.
        </p>
      </div>
    );
  }

  /*
   * =========================================================
   * LOADING EMPLOYEES
   * =========================================================
   */

  if (loadingEmployees) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6 text-center text-cyan-400">
        Loading employees...
      </div>
    );
  }

  /*
   * =========================================================
   * FUTURE MONTH SAFETY UI
   * =========================================================
   */

  if (
    isFutureMonth(
      year,
      month
    )
  ) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-slate-900 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">
                All Employees Monthly Attendance
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Future attendance is not available.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setYear(
                  currentYear
                );

                setMonth(
                  currentMonth
                );
              }}
              className="rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-700"
            >
              Go to Current Month
            </button>
          </div>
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
      {/* HEADER */}

      <div className="rounded-2xl bg-slate-900 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              All Employees Monthly Attendance
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Company-wide attendance summary
              for the selected month.
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Company: {companyId}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={
                changePreviousMonth
              }
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 transition hover:bg-slate-700"
            >
              ←
            </button>

            <div className="min-w-[160px] rounded-xl bg-slate-800 px-5 py-2 text-center font-semibold text-white">
              {monthName} {year}
            </div>

            <button
              type="button"
              onClick={
                changeNextMonth
              }
              disabled={
                nextMonthDisabled
              }
              className="rounded-xl bg-slate-800 px-4 py-2 text-slate-300 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-30"
            >
              →
            </button>
          </div>
        </div>
      </div>

      {/* CONTROLS */}

      <div className="rounded-2xl bg-slate-900 p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="w-full lg:max-w-md">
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
              placeholder="Name, employee ID or department"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />
          </div>

          <button
            type="button"
            onClick={
              exportAllEmployeesExcel
            }
            disabled={
              loadingReport ||
              filteredSummaries.length ===
                0
            }
            className="rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Export All Employees Excel
          </button>
        </div>
      </div>

      {/* REPORT LOADING */}

      {loadingReport && (
        <div className="rounded-2xl bg-slate-900 p-6 text-center text-cyan-400">
          Loading monthly attendance for all employees...
        </div>
      )}

      {/* REPORT */}

      {!loadingReport && (
        <div className="rounded-2xl bg-slate-900 p-6">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-white">
              Employee Summary
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {filteredSummaries.length} employee
              {filteredSummaries.length ===
              1
                ? ""
                : "s"} found
            </p>
          </div>

          {filteredSummaries.length ===
          0 ? (
            <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
              No attendance data found for this month.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1450px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-700 text-left text-sm text-slate-400">
                    <th className="px-4 py-4">
                      Employee
                    </th>

                    <th className="px-4 py-4">
                      Employee ID
                    </th>

                    <th className="px-4 py-4">
                      Department
                    </th>

                    <th className="px-4 py-4">
                      Joining Date
                    </th>

                    <th className="px-4 py-4">
                      Present
                    </th>

                    <th className="px-4 py-4">
                      Absent
                    </th>

                    <th className="px-4 py-4">
                      Weekly Off
                    </th>

                    <th className="px-4 py-4">
                      Holiday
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
                  {filteredSummaries.map(
                    (item) => (
                      <tr
                        key={
                          item.employeeId
                        }
                        className="border-b border-slate-800 transition hover:bg-slate-800/50"
                      >
                        <td className="px-4 py-4 font-semibold text-white">
                          {
                            item.employeeName
                          }
                        </td>

                        <td className="px-4 py-4 text-slate-300">
                          {
                            item.employeeCode
                          }
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {
                            item.department
                          }
                        </td>

                        <td className="px-4 py-4 text-slate-400">
                          {item.joiningDate ||
                            "-"}
                        </td>

                        <td className="px-4 py-4 font-semibold text-green-400">
                          {
                            item.present
                          }
                        </td>

                        <td className="px-4 py-4 font-semibold text-red-400">
                          {
                            item.absent
                          }
                        </td>

                        <td className="px-4 py-4 font-semibold text-yellow-400">
                          {
                            item.weeklyOff
                          }
                        </td>

                        <td className="px-4 py-4 font-semibold text-cyan-400">
                          {
                            item.holiday
                          }
                        </td>

                        <td className="px-4 py-4 font-semibold text-cyan-400">
                          {formatMinutes(
                            item.totalWorkingMinutes
                          )}
                        </td>

                        <td className="px-4 py-4 font-semibold text-orange-400">
                          {item.totalLateMinutes >
                          0
                            ? formatMinutes(
                                item.totalLateMinutes
                              )
                            : "On Time"}
                        </td>

                        <td className="px-4 py-4 font-semibold text-purple-400">
                          {item.totalEarlyMinutes >
                          0
                            ? formatMinutes(
                                item.totalEarlyMinutes
                              )
                            : "On Time"}
                        </td>

                        <td className="px-4 py-4">
                          <button
                            type="button"
                            disabled={
                              !item.employeeId
                            }
                            onClick={() => {
                              if (
                                !item.employeeId
                              ) {
                                toast.error(
                                  "Employee ID is missing"
                                );

                                return;
                              }

                              setSelectedEmployee(
                                item
                              );
                            }}
                            className="whitespace-nowrap rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            View Details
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
      )}

      {/* MONTHLY DETAILS */}

      {selectedEmployee?.employeeId &&
  year &&
  month && (
    <EmployeeMonthlyAttendanceDetails
      employeeId={selectedEmployee.employeeId}
      employeeName={selectedEmployee.employeeName}
      employeeCode={selectedEmployee.employeeCode}
      department={selectedEmployee.department}
      year={year}
      month={month}
      onClose={() =>
        setSelectedEmployee(null)
      }
    />
  )}
    </div>
  );
}