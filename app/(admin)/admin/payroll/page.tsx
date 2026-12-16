"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import toast from "react-hot-toast";

import {
  Calculator,
  Search,
  Wallet,
  Users,
  RefreshCw,
  Settings,
} from "lucide-react";

import { useRouter } from "next/navigation";

import {
  getEmployeesByCompany,
} from "@/services/employeeService";

import {
  getEmployeeSalaryStructuresByYear,
} from "@/services/payrollService";

import {
  Employee,
} from "@/types/employee";

import {
  EmployeeSalaryStructure,
} from "@/services/payrollService";

/**
 * =========================================================
 * MONTHS
 * =========================================================
 */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * =========================================================
 * COMPANY ID
 * =========================================================
 */

function getCurrentCompanyId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  const keys = [
    "companyId",
    "currentCompanyId",
    "userCompanyId",
  ];

  for (const key of keys) {
    const value =
      localStorage.getItem(key);

    if (value?.trim()) {
      return value
        .trim()
        .toUpperCase();
    }
  }

  return "";
}

/**
 * =========================================================
 * PAGE
 * =========================================================
 */

export default function AdminPayrollPage() {
  const router = useRouter();

  /**
   * =======================================================
   * COMPANY
   * =======================================================
   */

  const [companyId, setCompanyId] =
    useState("");

  /**
   * =======================================================
   * EMPLOYEES
   * =======================================================
   */

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  /**
   * =======================================================
   * SALARY STRUCTURES
   *
   * IMPORTANT:
   *
   * Only selected YEAR salary structures
   * are loaded.
   * =======================================================
   */

  const [
    salaryStructures,
    setSalaryStructures,
  ] = useState<
    EmployeeSalaryStructure[]
  >([]);

  /**
   * =======================================================
   * FILTERS
   * =======================================================
   */

  const [
    selectedMonth,
    setSelectedMonth,
  ] = useState(
    new Date().getMonth() + 1
  );

  const [
    selectedYear,
    setSelectedYear,
  ] = useState(
    new Date().getFullYear()
  );

  const [search, setSearch] =
    useState("");

  /**
   * =======================================================
   * LOADING
   * =======================================================
   */

  const [loading, setLoading] =
    useState(true);

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  /**
   * =======================================================
   * INITIAL LOAD
   * =======================================================
   */

  useEffect(() => {
    const id =
      getCurrentCompanyId();

    if (!id) {
      setCompanyId("");
      setLoading(false);

      toast.error(
        "Company ID not found."
      );

      return;
    }

    setCompanyId(id);

    loadPayrollData(
      id,
      selectedYear
    );
  }, []);

  /**
   * =======================================================
   * LOAD PAYROLL DATA
   * =======================================================
   */

  async function loadPayrollData(
    id: string,
    year: number,
    showRefresh = false
  ) {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [
        employeeData,
        salaryData,
      ] = await Promise.all([
        getEmployeesByCompany(id),

        getEmployeeSalaryStructuresByYear(
          id,
          year
        ),
      ]);

      /**
       * Only actual employees.
       *
       * Admin / Company Admin records
       * payroll table mein nahi aayenge.
       */

      const validEmployees =
        Array.isArray(employeeData)
          ? employeeData.filter(
              (employee) =>
                employee &&
                employee.id &&
                employee.role ===
                  "employee"
            )
          : [];

      setEmployees(
        validEmployees
      );

      setSalaryStructures(
        Array.isArray(salaryData)
          ? salaryData
          : []
      );
    } catch (error) {
      console.error(
        "❌ FAILED TO LOAD PAYROLL DATA:",
        error
      );

      toast.error(
        "Failed to load payroll data."
      );

      setEmployees([]);
      setSalaryStructures([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  /**
   * =======================================================
   * YEAR CHANGE
   * =======================================================
   */

  async function handleYearChange(
    value: number
  ) {
    setSelectedYear(value);

    if (!companyId) {
      return;
    }

    await loadPayrollData(
      companyId,
      value
    );
  }

  /**
   * =======================================================
   * REFRESH
   * =======================================================
   */

  async function handleRefresh() {
    if (!companyId) {
      toast.error(
        "Company ID not found."
      );

      return;
    }

    await loadPayrollData(
      companyId,
      selectedYear,
      true
    );
  }

  /**
   * =======================================================
   * EMPLOYEE + SALARY DATA
   * =======================================================
   *
   * IMPORTANT:
   *
   * salaryStructures already selected
   * year ke liye loaded hain.
   *
   * Employee ID:
   *
   * Employee Firestore document ID
   * =
   * salary.employeeId
   * =======================================================
   */

  const payrollEmployees =
    useMemo(() => {
      return employees.map(
        (employee) => {
          const salary =
            salaryStructures.find(
              (item) =>
                item.employeeId ===
                employee.id
            );

          return {
            employee,
            salary,
          };
        }
      );
    }, [
      employees,
      salaryStructures,
    ]);

  /**
   * =======================================================
   * SEARCH
   * =======================================================
   */

  const filteredEmployees =
    useMemo(() => {
      const value =
        search
          .trim()
          .toLowerCase();

      if (!value) {
        return payrollEmployees;
      }

      return payrollEmployees.filter(
        ({
          employee,
          salary,
        }) => {
          const firstName =
            String(
              employee.firstName || ""
            ).toLowerCase();

          const lastName =
            String(
              employee.lastName || ""
            ).toLowerCase();

          const employeeId =
            String(
              employee.employeeId || ""
            ).toLowerCase();

          const fullName =
            `${firstName} ${lastName}`.trim();

          const firestoreId =
            String(
              employee.id || ""
            ).toLowerCase();

          const salaryEmployeeId =
            String(
              salary?.employeeId || ""
            ).toLowerCase();

          return (
            employeeId.includes(
              value
            ) ||
            fullName.includes(
              value
            ) ||
            firestoreId.includes(
              value
            ) ||
            salaryEmployeeId.includes(
              value
            )
          );
        }
      );
    }, [
      payrollEmployees,
      search,
    ]);

  /**
   * =======================================================
   * SUMMARY
   * =======================================================
   */

  const totalEmployees =
    filteredEmployees.length;

  const employeesWithSalary =
    filteredEmployees.filter(
      ({ salary }) => !!salary
    ).length;

  const employeesWithoutSalary =
    totalEmployees -
    employeesWithSalary;

  const totalMonthlySalary =
    filteredEmployees.reduce(
      (total, { salary }) =>
        total +
        Number(
          salary?.monthlySalary || 0
        ),
      0
    );

  const totalGross =
    filteredEmployees.reduce(
      (total, { salary }) =>
        total +
        Number(
          salary?.grossSalary || 0
        ),
      0
    );

  const totalDeduction =
    filteredEmployees.reduce(
      (total, { salary }) =>
        total +
        Number(
          salary?.totalDeduction || 0
        ),
      0
    );

  const totalNet =
    filteredEmployees.reduce(
      (total, { salary }) =>
        total +
        Number(
          salary?.netSalary || 0
        ),
      0
    );

  /**
   * =======================================================
   * FORMAT AMOUNT
   * =======================================================
   */

  function formatAmount(
    value: number
  ) {
    return `₹${Number(
      value || 0
    ).toLocaleString("en-IN")}`;
  }

  /**
   * =======================================================
   * LOADING
   * =======================================================
   */

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center">
        <p className="text-slate-400">
          Loading Payroll...
        </p>
      </div>
    );
  }

  /**
   * =======================================================
   * UI
   * =======================================================
   */

  return (
    <div className="space-y-6">

      {/* ===================================================
          HEADER
          =================================================== */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <h1 className="text-3xl font-bold text-white">
            Monthly Payroll
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Generate and manage payroll for{" "}
            {MONTHS[selectedMonth - 1]}{" "}
            {selectedYear}.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            onClick={() =>
              router.push(
                "/admin/payroll/salary-structure"
              )
            }
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 font-semibold text-slate-200 transition hover:border-cyan-500 hover:text-cyan-400"
          >
            <Settings
              size={18}
            />

            Salary Structure
          </button>

          <button
            type="button"
            onClick={
              handleRefresh
            }
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 font-semibold text-white transition hover:bg-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={
                refreshing
                  ? "animate-spin"
                  : ""
              }
            />

            {refreshing
              ? "Refreshing..."
              : "Refresh"}
          </button>

        </div>

      </div>

      {/* ===================================================
          FILTERS
          =================================================== */}

      <div className="rounded-2xl bg-slate-900 p-5">

        <div className="grid gap-4 md:grid-cols-3">

          {/* MONTH */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Payroll Month
            </label>

            <select
              value={
                selectedMonth
              }
              onChange={(event) =>
                setSelectedMonth(
                  Number(
                    event.target.value
                  )
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
            >

              {MONTHS.map(
                (
                  month,
                  index
                ) => (
                  <option
                    key={month}
                    value={
                      index + 1
                    }
                  >
                    {month}
                  </option>
                )
              )}

            </select>

          </div>

          {/* YEAR */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Payroll Year
            </label>

            <select
              value={
                selectedYear
              }
              onChange={(event) =>
                handleYearChange(
                  Number(
                    event.target.value
                  )
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
            >

              {[0, 1, 2].map(
                (offset) => {
                  const year =
                    new Date().getFullYear() +
                    offset;

                  return (
                    <option
                      key={year}
                      value={year}
                    >
                      {year}
                    </option>
                  );
                }
              )}

            </select>

          </div>

          {/* SEARCH */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Search Employee
            </label>

            <div className="relative">

              <Search
                size={18}
                className="absolute left-3 top-3 text-slate-500"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Employee name / ID..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-cyan-500"
              />

            </div>

          </div>

        </div>

        {/* CURRENT PERIOD */}

        <div className="mt-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-4 py-3">

          <p className="text-sm text-cyan-300">
            Showing salary structures for{" "}
            <strong>
              {selectedYear}
            </strong>
            .
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Salary structure is year-based.
            The selected month will be used
            for monthly payroll processing.
          </p>

        </div>

      </div>

      {/* ===================================================
          SUMMARY
          =================================================== */}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">

        <SummaryCard
          title="Employees"
          value={
            totalEmployees.toString()
          }
          icon={
            <Users size={20} />
          }
        />

        <SummaryCard
          title="Salary Configured"
          value={
            employeesWithSalary.toString()
          }
          icon={
            <Calculator size={20} />
          }
        />

        <SummaryCard
          title="Not Configured"
          value={
            employeesWithoutSalary.toString()
          }
          icon={
            <Users size={20} />
          }
        />

        <SummaryCard
          title="Monthly Salary"
          value={formatAmount(
            totalMonthlySalary
          )}
          icon={
            <Wallet size={20} />
          }
        />

        <SummaryCard
          title="Gross Salary"
          value={formatAmount(
            totalGross
          )}
          icon={
            <Calculator size={20} />
          }
        />

        <SummaryCard
          title="Net Salary"
          value={formatAmount(
            totalNet
          )}
          icon={
            <Wallet size={20} />
          }
        />

      </div>

      {/* ===================================================
          DEDUCTION SUMMARY
          =================================================== */}

      <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">

        <div className="flex items-center justify-between gap-4">

          <div>
            <p className="text-sm text-slate-400">
              Total configured deductions
            </p>

            <p className="mt-1 text-2xl font-bold text-yellow-400">
              {formatAmount(
                totalDeduction
              )}
            </p>
          </div>

          <Wallet
            size={28}
            className="text-yellow-400"
          />

        </div>

      </div>

      {/* ===================================================
          TABLE
          =================================================== */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        {filteredEmployees.length ===
        0 ? (
          <div className="p-10 text-center">

            <p className="text-slate-400">
              No employees found.
            </p>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="whitespace-nowrap p-4 text-left text-sm text-slate-300">
                    Employee
                  </th>

                  <th className="whitespace-nowrap p-4 text-right text-sm text-slate-300">
                    Monthly Salary
                  </th>

                  <th className="whitespace-nowrap p-4 text-right text-sm text-slate-300">
                    Basic
                  </th>

                  <th className="whitespace-nowrap p-4 text-right text-sm text-slate-300">
                    HRA
                  </th>

                  <th className="whitespace-nowrap p-4 text-right text-sm text-slate-300">
                    Gross
                  </th>

                  <th className="whitespace-nowrap p-4 text-right text-sm text-slate-300">
                    Deduction
                  </th>

                  <th className="whitespace-nowrap p-4 text-right text-sm text-slate-300">
                    Net Salary
                  </th>

                  <th className="whitespace-nowrap p-4 text-center text-sm text-slate-300">
                    Status
                  </th>

                </tr>

              </thead>

              <tbody>

                {filteredEmployees.map(
                  ({
                    employee,
                    salary,
                  }) => {

                    const employeeName =
                      [
                        employee.firstName,
                        employee.lastName,
                      ]
                        .filter(Boolean)
                        .join(" ");

                    return (
                      <tr
                        key={
                          employee.id
                        }
                        className="border-b border-slate-800 transition hover:bg-slate-800/50"
                      >

                        {/* EMPLOYEE */}

                        <td className="p-4">

                          <p className="font-medium text-white">
                            {employeeName ||
                              "Unnamed Employee"}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              employee.employeeId ||
                              employee.id
                            }
                          </p>

                        </td>

                        {/* MONTHLY SALARY */}

                        <td className="p-4 text-right font-semibold text-cyan-400">

                          {salary
                            ? formatAmount(
                                Number(
                                  salary.monthlySalary ||
                                    0
                                )
                              )
                            : "—"}

                        </td>

                        {/* BASIC */}

                        <td className="p-4 text-right text-slate-300">

                          {salary
                            ? formatAmount(
                                Number(
                                  salary.basicSalary ||
                                    0
                                )
                              )
                            : "—"}

                        </td>

                        {/* HRA */}

                        <td className="p-4 text-right text-slate-300">

                          {salary
                            ? formatAmount(
                                Number(
                                  salary.hra ||
                                    0
                                )
                              )
                            : "—"}

                        </td>

                        {/* GROSS */}

                        <td className="p-4 text-right font-semibold text-white">

                          {salary
                            ? formatAmount(
                                Number(
                                  salary.grossSalary ||
                                    0
                                )
                              )
                            : "—"}

                        </td>

                        {/* DEDUCTION */}

                        <td className="p-4 text-right font-semibold text-yellow-400">

                          {salary
                            ? formatAmount(
                                Number(
                                  salary.totalDeduction ||
                                    0
                                )
                              )
                            : "—"}

                        </td>

                        {/* NET */}

                        <td className="p-4 text-right font-semibold text-green-400">

                          {salary
                            ? formatAmount(
                                Number(
                                  salary.netSalary ||
                                    0
                                )
                              )
                            : "—"}

                        </td>

                        {/* STATUS */}

                        <td className="p-4 text-center">

                          {salary ? (
                            <span className="inline-flex whitespace-nowrap rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400">
                              Configured
                            </span>
                          ) : (
                            <span className="inline-flex whitespace-nowrap rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400">
                              Not Configured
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

    </div>
  );
}

/**
 * =========================================================
 * SUMMARY CARD
 * =========================================================
 */

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <div className="flex items-center justify-between gap-3">

        <div className="min-w-0">

          <p className="text-sm text-slate-400">
            {title}
          </p>

          <p className="mt-2 truncate text-xl font-bold text-white">
            {value}
          </p>

        </div>

        <div className="shrink-0 rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
          {icon}
        </div>

      </div>

    </div>
  );
}