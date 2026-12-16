"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  User,
  Wallet,
} from "lucide-react";

import toast from "react-hot-toast";

import {
  getPayrollById,
  Payroll,
} from "@/services/payrollService";

import { getCompanies } from "@/services/companyService";

import { Company } from "@/types/company";

export default function SuperAdminPayrollDetailPage() {
  const params = useParams();

  const payrollId =
    typeof params.payrollId === "string"
      ? params.payrollId
      : "";

  const [payroll, setPayroll] =
    useState<Payroll | null>(null);

  const [companies, setCompanies] =
    useState<Company[]>([]);

  const [loading, setLoading] =
    useState(true);

  /**
   * =========================================================
   * LOAD PAYROLL
   * =========================================================
   */

  useEffect(() => {
    if (!payrollId) {
      return;
    }

    loadPayroll();
  }, [payrollId]);

  async function loadPayroll() {
    try {
      setLoading(true);

      const [
        payrollData,
        companyData,
      ] = await Promise.all([
        getPayrollById(
          payrollId
        ),

        getCompanies(),
      ]);

      if (!payrollData) {
        toast.error(
          "Payroll not found"
        );

        setPayroll(null);
        return;
      }

      setPayroll(payrollData);
      setCompanies(companyData);
    } catch (error) {
      console.error(
        "Failed to load payroll:",
        error
      );

      toast.error(
        "Failed to load payroll"
      );
    } finally {
      setLoading(false);
    }
  }

  /**
   * =========================================================
   * COMPANY NAME
   * =========================================================
   */

  function getCompanyName(
    companyId: string
  ) {
    const company =
      companies.find(
        (item) =>
          item.companyId ===
          companyId
      );

    return (
      company?.companyName ||
      companyId
    );
  }

  /**
   * =========================================================
   * FORMAT CURRENCY
   * =========================================================
   */

  function formatAmount(
    value: number
  ) {
    return `₹${Number(
      value || 0
    ).toLocaleString("en-IN")}`;
  }

  /**
   * =========================================================
   * FORMAT MONTH
   * =========================================================
   */

  function getMonthName(
    month: number
  ) {
    return new Date(
      2000,
      month - 1,
      1
    ).toLocaleString(
      "en-IN",
      {
        month: "long",
      }
    );
  }

  /**
   * =========================================================
   * LOADING
   * =========================================================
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
   * =========================================================
   * NOT FOUND
   * =========================================================
   */

  if (!payroll) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center">
        <p className="text-xl font-semibold text-white">
          Payroll not found
        </p>

        <Link
          href="/superadmin/payroll"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500"
        >
          <ArrowLeft size={16} />
          Back to Payroll
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* =====================================================
          BACK
      ===================================================== */}

      <div>
        <Link
          href="/superadmin/payroll"
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
        >
          <ArrowLeft size={18} />
          Back to Payroll
        </Link>
      </div>

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-cyan-500/10 p-4">
              <User
                size={30}
                className="text-cyan-400"
              />
            </div>

            <div>
              <h1 className="text-3xl font-bold text-white">
                {payroll.employeeName}
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Employee Code:{" "}
                {payroll.employeeCode ||
                  payroll.employeeId}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-400">

                <span className="flex items-center gap-2">
                  <Building2
                    size={15}
                    className="text-cyan-400"
                  />

                  {getCompanyName(
                    payroll.companyId
                  )}
                </span>

                <span className="flex items-center gap-2">
                  <CalendarDays
                    size={15}
                    className="text-cyan-400"
                  />

                  {getMonthName(
                    payroll.month
                  )}{" "}
                  {payroll.year}
                </span>

              </div>
            </div>

          </div>

          {/* STATUS */}

          <div>
            <span
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
                payroll.status ===
                "Paid"
                  ? "bg-green-500/20 text-green-400"
                  : payroll.status ===
                    "Processed"
                  ? "bg-blue-500/20 text-blue-400"
                  : "bg-yellow-500/20 text-yellow-400"
              }`}
            >
              {payroll.status ===
              "Paid" ? (
                <CheckCircle2
                  size={16}
                />
              ) : (
                <Clock3
                  size={16}
                />
              )}

              {payroll.status}
            </span>
          </div>

        </div>

      </div>

      {/* =====================================================
          ATTENDANCE
      ===================================================== */}

      <div>
        <h2 className="mb-4 text-xl font-bold text-white">
          Attendance Summary
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

          <DetailCard
            label="Working Days"
            value={String(
              payroll.workingDays
            )}
          />

          <DetailCard
            label="Present Days"
            value={String(
              payroll.presentDays
            )}
          />

          <DetailCard
            label="Absent Days"
            value={String(
              payroll.absentDays
            )}
          />

          <DetailCard
            label="Paid Leave"
            value={String(
              payroll.paidLeaveDays
            )}
          />

          <DetailCard
            label="Weekly Off"
            value={String(
              payroll.weeklyOffDays
            )}
          />

        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">

          <DetailCard
            label="Holiday Days"
            value={String(
              payroll.holidayDays
            )}
          />

        </div>
      </div>

      {/* =====================================================
          SALARY SUMMARY
      ===================================================== */}

      <div>
        <h2 className="mb-4 text-xl font-bold text-white">
          Salary Summary
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <SalaryCard
            label="Basic Salary"
            value={formatAmount(
              payroll.basicSalary
            )}
          />

          <SalaryCard
            label="Gross Salary"
            value={formatAmount(
              payroll.grossSalary
            )}
          />

          <SalaryCard
            label="Total Deductions"
            value={formatAmount(
              payroll.totalDeductions
            )}
          />

          <SalaryCard
            label="Net Salary"
            value={formatAmount(
              payroll.netSalary
            )}
            highlight
          />

        </div>
      </div>

      {/* =====================================================
          EARNINGS
      ===================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-5 text-xl font-bold text-white">
          Additional Earnings
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <AmountRow
            label="Overtime"
            amount={
              payroll.overtimeAmount
            }
          />

          <AmountRow
            label="Bonus"
            amount={
              payroll.bonusAmount
            }
          />

          <AmountRow
            label="Allowance"
            amount={
              payroll.allowanceAmount
            }
          />

        </div>

      </div>

      {/* =====================================================
          DEDUCTIONS
      ===================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-5 text-xl font-bold text-white">
          Deductions
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          <DeductionRow
            label="PF"
            enabled={
              payroll.pfEnabled
            }
            amount={
              payroll.pfAmount
            }
          />

          <DeductionRow
            label="ESI"
            enabled={
              payroll.esiEnabled
            }
            amount={
              payroll.esiAmount
            }
          />

          <DeductionRow
            label="Professional Tax"
            enabled={
              payroll.professionalTaxEnabled
            }
            amount={
              payroll.professionalTaxAmount
            }
          />

          <DeductionRow
            label="TDS"
            enabled={
              payroll.tdsEnabled
            }
            amount={
              payroll.tdsAmount
            }
          />

          <DeductionRow
            label="Loan"
            enabled={
              payroll.loanEnabled
            }
            amount={
              payroll.loanAmount
            }
          />

          <DeductionRow
            label="Other Deduction"
            enabled={
              payroll.otherDeductionEnabled
            }
            amount={
              payroll.otherDeductionAmount
            }
          />

        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-5">

          <span className="font-semibold text-slate-300">
            Total Deductions
          </span>

          <span className="text-xl font-bold text-red-400">
            {formatAmount(
              payroll.totalDeductions
            )}
          </span>

        </div>

      </div>

      {/* =====================================================
          FINAL PAYABLE
      ===================================================== */}

      <div className="rounded-2xl border border-green-500/20 bg-slate-900 p-6">

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-4">

            <div className="rounded-2xl bg-green-500/10 p-4">
              <Wallet
                size={28}
                className="text-green-400"
              />
            </div>

            <div>
              <p className="text-sm text-slate-400">
                Final Payable Salary
              </p>

              <p className="mt-1 text-3xl font-bold text-green-400">
                {formatAmount(
                  payroll.netSalary
                )}
              </p>
            </div>

          </div>

          <div className="text-left sm:text-right">

            <p className="text-sm text-slate-500">
              Payroll Status
            </p>

            <p className="mt-1 font-semibold text-white">
              {payroll.status}
            </p>

          </div>

        </div>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * DETAIL CARD
 * =========================================================
 */

function DetailCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <p className="text-sm text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-2xl font-bold text-white">
        {value}
      </p>

    </div>
  );
}

/**
 * =========================================================
 * SALARY CARD
 * =========================================================
 */

function SalaryCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <p className="text-sm text-slate-400">
        {label}
      </p>

      <p
        className={`mt-2 text-2xl font-bold ${
          highlight
            ? "text-green-400"
            : "text-white"
        }`}
      >
        {value}
      </p>

    </div>
  );
}

/**
 * =========================================================
 * AMOUNT ROW
 * =========================================================
 */

function AmountRow({
  label,
  amount,
}: {
  label: string;
  amount?: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-4">

      <span className="text-sm text-slate-400">
        {label}
      </span>

      <span className="font-semibold text-white">
        ₹
        {Number(
          amount || 0
        ).toLocaleString(
          "en-IN"
        )}
      </span>

    </div>
  );
}

/**
 * =========================================================
 * DEDUCTION ROW
 * =========================================================
 */

function DeductionRow({
  label,
  enabled,
  amount,
}: {
  label: string;
  enabled: boolean;
  amount: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-4">

      <div>
        <p className="text-sm font-medium text-white">
          {label}
        </p>

        <p className="mt-1 text-xs">
          {enabled ? (
            <span className="text-green-400">
              Enabled
            </span>
          ) : (
            <span className="text-slate-500">
              Disabled
            </span>
          )}
        </p>
      </div>

      <span
        className={`font-semibold ${
          enabled
            ? "text-red-400"
            : "text-slate-600"
        }`}
      >
        ₹
        {Number(
          amount || 0
        ).toLocaleString(
          "en-IN"
        )}
      </span>

    </div>
  );
}