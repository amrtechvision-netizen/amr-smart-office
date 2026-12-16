"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";

import toast from "react-hot-toast";

import {
  ArrowLeft,
  Building2,
  Users,
  CheckCircle2,
  Clock3,
  IndianRupee,
  ReceiptIndianRupee,
  Wallet,
  RefreshCw,
} from "lucide-react";

import {
  getCompany,
} from "@/services/companyService";

import {
  getCompanyPayrolls,
  Payroll,
} from "@/services/payrollService";

import {
  Company,
} from "@/types/company";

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
 * PAGE
 * =========================================================
 */

export default function CompanyPayrollDetailsPage() {
  const router =
    useRouter();

  const params =
    useParams();

  const searchParams =
    useSearchParams();

  /**
   * =======================================================
   * COMPANY ID
   * =======================================================
   *
   * URL:
   *
   * /superadmin/payroll/ZSN0001
   *
   * companyId = ZSN0001
   */

  const companyId =
    String(
      params.companyId || ""
    )
      .trim()
      .toUpperCase();

  /**
   * =======================================================
   * MONTH / YEAR
   * =======================================================
   */

  const currentDate =
    new Date();

  const month =
    Number(
      searchParams.get("month")
    ) ||
    currentDate.getMonth() + 1;

  const year =
    Number(
      searchParams.get("year")
    ) ||
    currentDate.getFullYear();

  /**
   * =======================================================
   * STATES
   * =======================================================
   */

  const [company, setCompany] =
    useState<Company | null>(
      null
    );

  const [payrolls, setPayrolls] =
    useState<Payroll[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  /**
   * =======================================================
   * LOAD DATA
   * =======================================================
   */

  async function loadData(
    showLoader = true
  ) {
    if (!companyId) {
      toast.error(
        "Company ID not found."
      );

      setLoading(false);

      return;
    }

    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      console.log(
        "🔥 LOADING COMPANY PAYROLL:",
        {
          companyId,
          month,
          year,
        }
      );

      /**
       * Load company
       */

      const companyData =
        await getCompany(
          companyId
        );

      if (!companyData) {
        toast.error(
          "Company not found."
        );

        setCompany(null);
        setPayrolls([]);

        return;
      }

      setCompany(
        companyData
      );

      /**
       * Load company payrolls
       *
       * IMPORTANT:
       *
       * This fetches ALL employee payroll
       * records for selected company,
       * month and year.
       */

      const payrollData =
        await getCompanyPayrolls(
          companyId,
          month,
          year
        );

      console.log(
        "🔥 COMPANY PAYROLL DATA:",
        payrollData
      );

      setPayrolls(
        payrollData
      );
    } catch (error) {
      console.error(
        "❌ COMPANY PAYROLL LOAD ERROR:",
        error
      );

      toast.error(
        "Failed to load company payroll."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  /**
   * =======================================================
   * LOAD
   * =======================================================
   */

  useEffect(() => {
    loadData();
  }, [
    companyId,
    month,
    year,
  ]);

  /**
   * =======================================================
   * SUMMARY
   * =======================================================
   */

  const summary =
    useMemo(() => {
      const totalEmployees =
        payrolls.length;

      const processedEmployees =
        payrolls.filter(
          (item) =>
            item.status === "Processed" ||
            item.status === "Paid"
        ).length;

      const paidEmployees =
        payrolls.filter(
          (item) =>
            item.status === "Paid"
        ).length;

      const pendingEmployees =
        Math.max(
          0,
          totalEmployees -
            processedEmployees
        );

      const totalGrossSalary =
        payrolls.reduce(
          (total, item) =>
            total +
            Number(
              item.grossSalary || 0
            ),
          0
        );

      const totalDeductions =
        payrolls.reduce(
          (total, item) =>
            total +
            Number(
              item.totalDeductions || 0
            ),
          0
        );

      const totalNetSalary =
        payrolls.reduce(
          (total, item) =>
            total +
            Number(
              item.netSalary || 0
            ),
          0
        );

      return {
        totalEmployees,
        processedEmployees,
        paidEmployees,
        pendingEmployees,
        totalGrossSalary,
        totalDeductions,
        totalNetSalary,
      };
    }, [
      payrolls,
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
      "en-IN"
    )}`;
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
            size={35}
            className="mx-auto mb-4 animate-spin text-cyan-400"
          />

          <p className="text-slate-400">
            Loading company payroll...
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

        <div className="flex items-center gap-4">

          <button
            type="button"
            onClick={() =>
              router.push(
                "/superadmin/payroll"
              )
            }
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >

            <ArrowLeft
              size={20}
            />

          </button>

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-cyan-500/10 p-3">

              <Building2
                size={26}
                className="text-cyan-400"
              />

            </div>

            <div>

              <h1 className="text-3xl font-bold text-white">
                {
                  company?.companyName ||
                  "Company Payroll"
                }
              </h1>

              <p className="mt-1 text-sm text-slate-400">

                {companyId}

                {" • "}

                {MONTHS[
                  month - 1
                ]}

                {" "}

                {year}

              </p>

            </div>

          </div>

        </div>

        <button
          type="button"
          onClick={() =>
            loadData(false)
          }
          disabled={
            refreshing
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-medium text-white transition hover:bg-slate-700 disabled:opacity-50"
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
          SUMMARY
      =================================================== */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <SummaryCard
          title="Employees"
          value={
            summary.totalEmployees
          }
          icon={
            <Users size={22} />
          }
          color="cyan"
        />

        <SummaryCard
          title="Processed"
          value={
            summary.processedEmployees
          }
          icon={
            <CheckCircle2
              size={22}
            />
          }
          color="blue"
        />

        <SummaryCard
          title="Pending"
          value={
            summary.pendingEmployees
          }
          icon={
            <Clock3 size={22} />
          }
          color="orange"
        />

        <SummaryCard
          title="Paid"
          value={
            summary.paidEmployees
          }
          icon={
            <Wallet size={22} />
          }
          color="green"
        />

      </div>

      {/* ===================================================
          FINANCIAL SUMMARY
      =================================================== */}

      <div className="grid gap-4 md:grid-cols-3">

        <FinancialCard
          title="Total Gross Salary"
          value={formatCurrency(
            summary.totalGrossSalary
          )}
          icon={
            <IndianRupee
              size={22}
            />
          }
        />

        <FinancialCard
          title="Total Deductions"
          value={formatCurrency(
            summary.totalDeductions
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
            summary.totalNetSalary
          )}
          icon={
            <Wallet size={22} />
          }
          highlight
        />

      </div>

      {/* ===================================================
          PAYROLL TABLE
      =================================================== */}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        <div className="border-b border-slate-800 p-6">

          <h2 className="text-xl font-bold text-white">
            Employee Payroll
          </h2>

          <p className="mt-1 text-sm text-slate-400">

            {MONTHS[
              month - 1
            ]}

            {" "}

            {year}

          </p>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full">

            <thead className="border-b border-slate-800 bg-slate-950/50">

              <tr>

                <TableHead>
                  Employee
                </TableHead>

                <TableHead>
                  Basic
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

              </tr>

            </thead>

            <tbody>

              {payrolls.map(
                (payroll) => (

                  <tr
                    key={
                      payroll.id
                    }
                    className="border-b border-slate-800 transition hover:bg-slate-800/40"
                  >

                    <td className="px-6 py-5">

                      <p className="font-semibold text-white">
                        {
                          payroll.employeeName
                        }
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {
                          payroll.employeeCode ||
                          payroll.employeeId
                        }
                      </p>

                    </td>

                    <TableData>
                      {formatCurrency(
                        payroll.basicSalary
                      )}
                    </TableData>

                    <TableData>
                      {formatCurrency(
                        payroll.grossSalary
                      )}
                    </TableData>

                    <TableData>
                      <span className="text-red-400">

                        {formatCurrency(
                          payroll.totalDeductions
                        )}

                      </span>
                    </TableData>

                    <TableData>
                      <span className="font-semibold text-emerald-400">

                        {formatCurrency(
                          payroll.netSalary
                        )}

                      </span>
                    </TableData>

                    <td className="px-6 py-5">

                      <StatusBadge
                        status={
                          payroll.status
                        }
                      />

                    </td>

                  </tr>
                )
              )}

              {payrolls.length ===
                0 && (

                <tr>

                  <td
                    colSpan={6}
                    className="px-6 py-16 text-center"
                  >

                    <Wallet
                      size={40}
                      className="mx-auto mb-3 text-slate-600"
                    />

                    <p className="font-medium text-slate-400">
                      No payroll records found.
                    </p>

                    <p className="mt-1 text-sm text-slate-600">

                      Payroll has not been processed for{" "}

                      {MONTHS[
                        month - 1
                      ]}{" "}

                      {year}.

                    </p>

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
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color:
    | "cyan"
    | "blue"
    | "orange"
    | "green";
}) {
  const colors = {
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

      <div className="flex items-center justify-between">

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

        </div>

        <div
          className={`rounded-xl p-3 ${colors[color]}`}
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

      <div className="flex items-center justify-between">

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
 * STATUS BADGE
 * =========================================================
 */

function StatusBadge({
  status,
}: {
  status: Payroll["status"];
}) {
  const styles = {
    Draft:
      "bg-orange-500/10 text-orange-400",

    Processed:
      "bg-cyan-500/10 text-cyan-400",

    Paid:
      "bg-emerald-500/10 text-emerald-400",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles[status]}`}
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