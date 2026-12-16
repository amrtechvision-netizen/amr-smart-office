"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import toast from "react-hot-toast";

import {
  Building2,
  Users,
  CheckCircle2,
  Clock3,
  IndianRupee,
  Search,
  Eye,
  RefreshCw,
  Wallet,
  ReceiptIndianRupee,
  AlertCircle,
  Building,
} from "lucide-react";

import {
  getCompanies,
} from "@/services/companyService";

import {
  calculateSuperAdminPayrollOverview,
  CompanyPayrollSummary,
  getAllCompaniesPayrollSummary,
  SuperAdminPayrollOverview,
} from "@/services/superAdminPayrollService";

/**
 * =========================================================
 * MONTHS
 * =========================================================
 */

const MONTHS = [
  {
    value: 1,
    label: "January",
  },
  {
    value: 2,
    label: "February",
  },
  {
    value: 3,
    label: "March",
  },
  {
    value: 4,
    label: "April",
  },
  {
    value: 5,
    label: "May",
  },
  {
    value: 6,
    label: "June",
  },
  {
    value: 7,
    label: "July",
  },
  {
    value: 8,
    label: "August",
  },
  {
    value: 9,
    label: "September",
  },
  {
    value: 10,
    label: "October",
  },
  {
    value: 11,
    label: "November",
  },
  {
    value: 12,
    label: "December",
  },
];

/**
 * =========================================================
 * PAGE
 * =========================================================
 */

export default function SuperAdminPayrollPage() {
  const router =
    useRouter();

  /**
   * =======================================================
   * CURRENT DATE
   * =======================================================
   */

  const currentDate =
    new Date();

  /**
   * =======================================================
   * FILTER STATES
   * =======================================================
   */

  const [month, setMonth] =
    useState(
      currentDate.getMonth() + 1
    );

  const [year, setYear] =
    useState(
      currentDate.getFullYear()
    );

  const [search, setSearch] =
    useState("");

  /**
   * =======================================================
   * DATA STATES
   * =======================================================
   */

  const [
    payrollSummaries,
    setPayrollSummaries,
  ] = useState<
    CompanyPayrollSummary[]
  >([]);

  const [
    overview,
    setOverview,
  ] =
    useState<
      SuperAdminPayrollOverview | null
    >(null);

  /**
   * =======================================================
   * UI STATES
   * =======================================================
   */

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  /**
   * =======================================================
   * LOAD PAYROLL DATA
   * =======================================================
   */

  const loadPayrollData =
    useCallback(
      async (
        showLoader = true
      ) => {
        try {
          setError("");

          if (showLoader) {
            setLoading(true);
          } else {
            setRefreshing(true);
          }

          /**
           * =================================================
           * LOAD COMPANIES
           * =================================================
           */

          const companiesData =
            await getCompanies();

          /**
           * =================================================
           * ONLY ACTIVE COMPANIES
           * =================================================
           */

          const activeCompanies =
            companiesData.filter(
              (company) =>
                company.status ===
                "Active"
            );

          /**
           * =================================================
           * GET COMPANY-WISE PAYROLL SUMMARY
           * =================================================
           */

          const summaries =
            await getAllCompaniesPayrollSummary(
              activeCompanies,
              month,
              year
            );

          setPayrollSummaries(
            summaries
          );

          /**
           * =================================================
           * CALCULATE GLOBAL OVERVIEW
           * =================================================
           */

          const calculatedOverview =
            calculateSuperAdminPayrollOverview(
              summaries,
              month,
              year
            );

          setOverview(
            calculatedOverview
          );
        } catch (error) {
          console.error(
            "❌ SUPER ADMIN PAYROLL ERROR:",
            error
          );

          setError(
            "Failed to load payroll data."
          );

          toast.error(
            "Failed to load payroll data."
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      [
        month,
        year,
      ]
    );

  /**
   * =======================================================
   * INITIAL LOAD
   * =======================================================
   */

  useEffect(() => {
    loadPayrollData();
  }, [
    loadPayrollData,
  ]);

  /**
   * =======================================================
   * FILTER COMPANIES
   * =======================================================
   */

  const filteredSummaries =
    useMemo(() => {
      const searchValue =
        search
          .trim()
          .toLowerCase();

      if (!searchValue) {
        return payrollSummaries;
      }

      return payrollSummaries.filter(
        (item) => {
          const companyName =
            String(
              item.companyName || ""
            ).toLowerCase();

          const companyId =
            String(
              item.companyId || ""
            ).toLowerCase();

          return (
            companyName.includes(
              searchValue
            ) ||
            companyId.includes(
              searchValue
            )
          );
        }
      );
    }, [
      payrollSummaries,
      search,
    ]);

  /**
   * =======================================================
   * FORMAT CURRENCY
   * =======================================================
   */

  function formatCurrency(
    amount: number
  ) {
    return `₹${Number(
      amount || 0
    ).toLocaleString(
      "en-IN",
      {
        maximumFractionDigits: 2,
      }
    )}`;
  }

  /**
   * =======================================================
   * GET SELECTED MONTH
   * =======================================================
   */

  const selectedMonth =
    MONTHS.find(
      (item) =>
        item.value === month
    )?.label || "";

  /**
   * =======================================================
   * OPEN COMPANY PAYROLL
   * =======================================================
   */

  function handleViewCompanyPayroll(
    companyId: string
  ) {
    if (!companyId) {
      toast.error(
        "Company ID not found."
      );

      return;
    }

    router.push(
      `/superadmin/payroll/${encodeURIComponent(
        companyId
      )}?month=${month}&year=${year}`
    );
  }

  /**
   * =======================================================
   * LOADING
   * =======================================================
   */

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">

        <div className="text-center">

          <RefreshCw
            className="mx-auto mb-4 animate-spin text-cyan-400"
            size={35}
          />

          <p className="text-slate-400">
            Loading company payroll data...
          </p>

        </div>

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

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

        <div>

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-cyan-500/10 p-3">

              <Wallet
                className="text-cyan-400"
                size={28}
              />

            </div>

            <div>

              <h1 className="text-3xl font-bold text-white">
                Payroll Management
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Monitor and manage payroll across all companies.
              </p>

            </div>

          </div>

        </div>

        <button
          type="button"
          onClick={() =>
            loadPayrollData(false)
          }
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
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

      {/* ===================================================
          ERROR
      =================================================== */}

      {error && (

        <div className="flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4">

          <AlertCircle
            size={20}
            className="text-red-400"
          />

          <div className="flex-1">

            <p className="text-sm font-medium text-red-300">
              {error}
            </p>

          </div>

          <button
            type="button"
            onClick={() =>
              loadPayrollData()
            }
            className="rounded-lg bg-red-500/20 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-500/30"
          >
            Retry
          </button>

        </div>
      )}

      {/* ===================================================
          FILTERS
      =================================================== */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <div className="grid gap-4 md:grid-cols-3">

          {/* SEARCH */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Search Company
            </label>

            <div className="relative">

              <Search
                size={18}
                className="absolute left-3 top-3.5 text-slate-500"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Company name or ID..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none transition focus:border-cyan-500"
              />

            </div>

          </div>

          {/* MONTH */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Payroll Month
            </label>

            <select
              value={month}
              onChange={(event) =>
                setMonth(
                  Number(
                    event.target.value
                  )
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
            >

              {MONTHS.map(
                (item) => (

                  <option
                    key={item.value}
                    value={item.value}
                  >
                    {item.label}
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
              value={year}
              onChange={(event) =>
                setYear(
                  Number(
                    event.target.value
                  )
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
            >

              {[
                currentDate.getFullYear() - 1,
                currentDate.getFullYear(),
                currentDate.getFullYear() + 1,
              ].map(
                (itemYear) => (

                  <option
                    key={itemYear}
                    value={itemYear}
                  >
                    {itemYear}
                  </option>
                )
              )}

            </select>

          </div>

        </div>

      </div>

      {/* ===================================================
          OVERVIEW CARDS
      =================================================== */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="Total Companies"
          value={
            overview?.totalCompanies ||
            0
          }
          subtitle={`${overview?.companiesWithPayroll || 0} with payroll`}
          icon={
            <Building2 size={22} />
          }
          color="cyan"
        />

        <SummaryCard
          title="Total Employees"
          value={
            overview?.totalEmployees ||
            0
          }
          subtitle={`${overview?.processedEmployees || 0} processed`}
          icon={
            <Users size={22} />
          }
          color="blue"
        />

        <SummaryCard
          title="Pending Employees"
          value={
            overview?.pendingEmployees ||
            0
          }
          subtitle="Payroll not processed"
          icon={
            <Clock3 size={22} />
          }
          color="orange"
        />

        <SummaryCard
          title="Paid Employees"
          value={
            overview?.paidEmployees ||
            0
          }
          subtitle="Salary payment completed"
          icon={
            <CheckCircle2 size={22} />
          }
          color="green"
        />

      </div>

      {/* ===================================================
          FINANCIAL OVERVIEW
      =================================================== */}

      <div className="grid gap-4 md:grid-cols-3">

        <FinancialCard
          title="Total Gross Salary"
          value={formatCurrency(
            overview?.totalGrossSalary ||
              0
          )}
          icon={
            <IndianRupee size={22} />
          }
        />

        <FinancialCard
          title="Total Deductions"
          value={formatCurrency(
            overview?.totalDeductions ||
              0
          )}
          icon={
            <ReceiptIndianRupee
              size={22}
            />
          }
        />

        <FinancialCard
          title="Total Net Salary"
          value={formatCurrency(
            overview?.totalNetSalary ||
              0
          )}
          icon={
            <Wallet size={22} />
          }
          highlight
        />

      </div>

      {/* ===================================================
          COMPANY PAYROLL TABLE
      =================================================== */}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        <div className="flex flex-col gap-2 border-b border-slate-800 p-6 md:flex-row md:items-center md:justify-between">

          <div>

            <h2 className="text-xl font-bold text-white">
              Company-wise Payroll
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              {selectedMonth} {year}
            </p>

          </div>

          <span className="text-sm text-slate-500">
            {filteredSummaries.length}{" "}
            {filteredSummaries.length === 1
              ? "Company"
              : "Companies"}
          </span>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full">

            <thead className="border-b border-slate-800 bg-slate-950/50">

              <tr>

                <TableHead>
                  Company
                </TableHead>

                <TableHead>
                  Employees
                </TableHead>

                <TableHead>
                  Processed
                </TableHead>

                <TableHead>
                  Pending
                </TableHead>

                <TableHead>
                  Gross Salary
                </TableHead>

                <TableHead>
                  Deductions
                </TableHead>

                <TableHead>
                  Net Salary
                </TableHead>

                <TableHead>
                  Status
                </TableHead>

                <TableHead>
                  Action
                </TableHead>

              </tr>

            </thead>

            <tbody>

              {filteredSummaries.map(
                (item) => (

                  <tr
                    key={item.companyId}
                    className="border-b border-slate-800 transition hover:bg-slate-800/40"
                  >

                    {/* COMPANY */}

                    <td className="px-6 py-5">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10">

                          <Building2
                            size={19}
                            className="text-cyan-400"
                          />

                        </div>

                        <div className="min-w-0">

                          <p className="truncate font-semibold text-white">
                            {
                              item.companyName
                            }
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {
                              item.companyId
                            }
                          </p>

                        </div>

                      </div>

                    </td>

                    {/* TOTAL EMPLOYEES */}

                    <TableData>
                      {item.totalEmployees}
                    </TableData>

                    {/* PROCESSED */}

                    <TableData>
                      <span className="font-medium text-cyan-400">
                        {
                          item.processedEmployees
                        }
                      </span>
                    </TableData>

                    {/* PENDING */}

                    <TableData>

                      <span
                        className={
                          item.pendingEmployees >
                          0
                            ? "font-medium text-orange-400"
                            : "font-medium text-emerald-400"
                        }
                      >
                        {
                          item.pendingEmployees
                        }
                      </span>

                    </TableData>

                    {/* GROSS */}

                    <TableData>
                      {formatCurrency(
                        item.totalGrossSalary
                      )}
                    </TableData>

                    {/* DEDUCTIONS */}

                    <TableData>

                      <span className="text-red-400">
                        {formatCurrency(
                          item.totalDeductions
                        )}
                      </span>

                    </TableData>

                    {/* NET */}

                    <TableData>

                      <span className="font-semibold text-emerald-400">
                        {formatCurrency(
                          item.totalNetSalary
                        )}
                      </span>

                    </TableData>

                    {/* STATUS */}

                    <td className="px-6 py-5">

                      <PayrollStatusBadge
                        status={
                          item.payrollStatus
                        }
                      />

                    </td>

                    {/* ACTION */}

                    <td className="px-6 py-5">

                      <button
                        type="button"
                        onClick={() =>
                          handleViewCompanyPayroll(
                            item.companyId
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-cyan-500"
                      >

                        <Eye size={16} />

                        View

                      </button>

                    </td>

                  </tr>
                )
              )}

              {/* EMPTY */}

              {filteredSummaries.length ===
                0 && (

                <tr>

                  <td
                    colSpan={9}
                    className="px-6 py-16 text-center"
                  >

                    <div className="mx-auto flex max-w-sm flex-col items-center">

                      <div className="mb-4 rounded-2xl bg-slate-800 p-4">

                        <Building
                          size={36}
                          className="text-slate-500"
                        />

                      </div>

                      <p className="font-medium text-slate-300">
                        No companies found
                      </p>

                      <p className="mt-1 text-sm text-slate-500">

                        {search
                          ? "Try changing your search keyword."
                          : "No active companies are available."}

                      </p>

                    </div>

                  </td>

                </tr>
              )}

            </tbody>

          </table>

        </div>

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
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: React.ReactNode;
  color:
    | "cyan"
    | "blue"
    | "orange"
    | "green";
}) {
  const colorClasses = {
    cyan:
      "bg-cyan-500/10 text-cyan-400",

    blue:
      "bg-blue-500/10 text-blue-400",

    orange:
      "bg-orange-500/10 text-orange-400",

    green:
      "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

      <div className="flex items-start justify-between gap-4">

        <div>

          <p className="text-sm text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-3xl font-bold text-white">
            {Number(
              value || 0
            ).toLocaleString(
              "en-IN"
            )}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            {subtitle}
          </p>

        </div>

        <div
          className={`rounded-xl p-3 ${colorClasses[color]}`}
        >
          {icon}
        </div>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * FINANCIAL CARD
 * =========================================================
 */

function FinancialCard({
  title,
  value,
  icon,
  highlight = false,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-6"
          : "rounded-2xl border border-slate-800 bg-slate-900 p-6"
      }
    >

      <div className="flex items-center justify-between gap-4">

        <div>

          <p className="text-sm text-slate-400">
            {title}
          </p>

          <p
            className={
              highlight
                ? "mt-3 text-3xl font-bold text-emerald-400"
                : "mt-3 text-3xl font-bold text-white"
            }
          >
            {value}
          </p>

        </div>

        <div
          className={
            highlight
              ? "rounded-xl bg-emerald-500/10 p-3 text-emerald-400"
              : "rounded-xl bg-cyan-500/10 p-3 text-cyan-400"
          }
        >
          {icon}
        </div>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * PAYROLL STATUS BADGE
 * =========================================================
 */

function PayrollStatusBadge({
  status,
}: {
  status:
    | "Not Processed"
    | "Partially Processed"
    | "Processed"
    | "Paid";
}) {
  const statusClasses = {
    "Not Processed":
      "bg-slate-700/50 text-slate-300",

    "Partially Processed":
      "bg-orange-500/10 text-orange-400",

    Processed:
      "bg-cyan-500/10 text-cyan-400",

    Paid:
      "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[status]}`}
    >
      {status}
    </span>
  );
}

/**
 * =========================================================
 * TABLE HEAD
 * =========================================================
 */

function TableHead({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <th className="whitespace-nowrap px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
      {children}
    </th>
  );
}

/**
 * =========================================================
 * TABLE DATA
 * =========================================================
 */

function TableData({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <td className="whitespace-nowrap px-6 py-5 text-sm text-slate-300">
      {children}
    </td>
  );
}