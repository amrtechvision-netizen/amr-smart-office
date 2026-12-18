"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  CalendarDays,
  IndianRupee,
  TrendingUp,
  Download,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import {
  getEmployeePayrolls,
  type Payroll,
} from "@/services/payrollService";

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

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function getStatusClass(status: string) {
  if (status === "Paid") {
    return "bg-green-500/15 text-green-400";
  }

  if (status === "Processed") {
    return "bg-blue-500/15 text-blue-400";
  }

  return "bg-yellow-500/15 text-yellow-400";
}

export default function EmployeePayrollPage() {
  const { employee, loading: authLoading } = useAuth();

  const today = new Date();

  const [selectedMonth, setSelectedMonth] = useState(
    today.getMonth() + 1
  );

  const [selectedYear, setSelectedYear] = useState(
    today.getFullYear()
  );

  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const years = Array.from(
    { length: 6 },
    (_, index) => today.getFullYear() - index
  );

  useEffect(() => {
    if (authLoading) return;

    if (!employee?.companyId || !employee?.employeeId) {
      setPayrolls([]);
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadPayroll() {
      try {
        setLoading(true);
        setError("");

        const result = await getEmployeePayrolls(
          employee!.companyId,
          employee!.employeeId,
          selectedMonth,
          selectedYear
        );

        if (!cancelled) {
          // Draft payrolls are not displayed to employees.
          setPayrolls(
            result.filter(
              (item) =>
                item.status === "Processed" ||
                item.status === "Paid"
            )
          );
        }
      } catch (err) {
        console.error("Employee payroll loading error:", err);

        if (!cancelled) {
          setError("Unable to load payroll. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadPayroll();

    return () => {
      cancelled = true;
    };
  }, [
    employee,
    authLoading,
    selectedMonth,
    selectedYear,
  ]);

  const selectedPayroll = useMemo(
    () => payrolls[0] || null,
    [payrolls]
  );

  const totalNetSalary = useMemo(
    () =>
      payrolls.reduce(
        (total, item) => total + Number(item.netSalary || 0),
        0
      ),
    [payrolls]
  );

  const totalGrossSalary = useMemo(
    () =>
      payrolls.reduce(
        (total, item) => total + Number(item.grossSalary || 0),
        0
      ),
    [payrolls]
  );

  const totalDeductions = useMemo(
    () =>
      payrolls.reduce(
        (total, item) =>
          total + Number(item.totalDeductions || 0),
        0
      ),
    [payrolls]
  );

  function downloadPayslip(payroll: Payroll) {
    const rows = [
      ["Employee Name", payroll.employeeName],
      ["Employee ID", payroll.employeeId],
      ["Month", MONTHS[payroll.month - 1] || payroll.month],
      ["Year", payroll.year],
      ["Working Days", payroll.workingDays],
      ["Present Days", payroll.presentDays],
      ["Absent Days", payroll.absentDays],
      ["Basic Salary", payroll.basicSalary],
      ["Overtime", payroll.overtimeAmount || 0],
      ["Bonus", payroll.bonusAmount || 0],
      ["Allowance", payroll.allowanceAmount || 0],
      ["Gross Salary", payroll.grossSalary],
      ["PF", payroll.pfAmount],
      ["ESI", payroll.esiAmount],
      ["Professional Tax", payroll.professionalTaxAmount],
      ["TDS", payroll.tdsAmount],
      ["Loan", payroll.loanAmount],
      ["Other Deduction", payroll.otherDeductionAmount],
      ["Total Deductions", payroll.totalDeductions],
      ["Net Salary", payroll.netSalary],
      ["Status", payroll.status],
    ];

    const csv = rows
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Payslip-${payroll.month}-${payroll.year}.csv`;
    link.click();

    URL.revokeObjectURL(url);
  }

  if (authLoading) {
    return (
      <div className="p-6 text-slate-400">
        Loading payroll...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-white">
        Employee information not found.
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-white md:p-8">

      <div>
        <h1 className="text-3xl font-bold">My Payroll</h1>
        <p className="mt-2 text-sm text-slate-400">
          View your monthly salary and payslip details.
        </p>
      </div>

      {/* Filters */}

      <div className="flex flex-col gap-4 rounded-2xl bg-slate-900 p-5 sm:flex-row sm:items-center">

        <div className="flex items-center gap-2 text-slate-300">
          <CalendarDays className="text-cyan-400" />
          <span className="font-medium">Select Period</span>
        </div>

        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(Number(e.target.value))}
          className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
        >
          {MONTHS.map((month, index) => (
            <option key={month} value={index + 1}>
              {month}
            </option>
          ))}
        </select>

        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none"
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setSelectedMonth(today.getMonth() + 1);
            setSelectedYear(today.getFullYear());
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-3 text-sm hover:bg-slate-700"
        >
          <RefreshCw size={16} />
          Current Month
        </button>

      </div>

      {loading ? (
        <div className="rounded-2xl bg-slate-900 p-10 text-center text-slate-400">
          Loading payroll records...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-400">
          {error}
        </div>
      ) : (
        <>
          {/* Summary Cards */}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Gross Salary</p>
                <TrendingUp className="text-cyan-400" />
              </div>

              <h2 className="mt-4 text-2xl font-bold">
                {formatCurrency(totalGrossSalary)}
              </h2>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Total Deductions</p>
                <Wallet className="text-orange-400" />
              </div>

              <h2 className="mt-4 text-2xl font-bold">
                {formatCurrency(totalDeductions)}
              </h2>
            </div>

            <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-5 sm:col-span-2 xl:col-span-1">
              <div className="flex items-center justify-between">
                <p className="text-sm text-cyan-200">Net Salary</p>
                <IndianRupee className="text-cyan-400" />
              </div>

              <h2 className="mt-4 text-2xl font-bold text-cyan-300">
                {formatCurrency(totalNetSalary)}
              </h2>
            </div>

          </div>

          {/* Payroll Details */}

          {selectedPayroll ? (
            <div className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900 p-5 md:p-7">

              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

                <div>
                  <h2 className="text-xl font-bold">
                    Salary Details
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    {MONTHS[selectedPayroll.month - 1]}{" "}
                    {selectedPayroll.year}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">

                  <span
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${getStatusClass(
                      selectedPayroll.status
                    )}`}
                  >
                    {selectedPayroll.status}
                  </span>

                  <button
                    type="button"
                    onClick={() => downloadPayslip(selectedPayroll)}
                    className="flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold hover:bg-cyan-700"
                  >
                    <Download size={17} />
                    Download
                  </button>

                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {[
                  ["Employee Name", selectedPayroll.employeeName || employee.fullName],
                  ["Employee ID", selectedPayroll.employeeId],
                  ["Working Days", selectedPayroll.workingDays],
                  ["Present Days", selectedPayroll.presentDays],
                  ["Absent Days", selectedPayroll.absentDays],
                  ["Paid Leave", selectedPayroll.paidLeaveDays],
                  ["Weekly Off", selectedPayroll.weeklyOffDays],
                  ["Holidays", selectedPayroll.holidayDays],
                ].map(([label, value]) => (
                  <div
                    key={String(label)}
                    className="rounded-xl bg-slate-800/70 p-4"
                  >
                    <p className="text-xs text-slate-400">{label}</p>
                    <p className="mt-2 font-semibold">{value ?? "-"}</p>
                  </div>
                ))}

              </div>

              <div className="grid gap-6 lg:grid-cols-2">

                {/* Earnings */}

                <div className="rounded-xl border border-slate-700 p-5">
                  <h3 className="mb-4 text-lg font-semibold text-green-400">
                    Earnings
                  </h3>

                  {[
                    ["Basic Salary", selectedPayroll.basicSalary],
                    ["Overtime", selectedPayroll.overtimeAmount],
                    ["Bonus", selectedPayroll.bonusAmount],
                    ["Allowance", selectedPayroll.allowanceAmount],
                  ].map(([label, amount]) => (
                    <div
                      key={String(label)}
                      className="flex justify-between gap-3 border-b border-slate-800 py-3 text-sm"
                    >
                      <span className="text-slate-400">{label}</span>
                      <span>{formatCurrency(Number(amount || 0))}</span>
                    </div>
                  ))}

                  <div className="mt-4 flex justify-between font-bold">
                    <span>Gross Salary</span>
                    <span className="text-green-400">
                      {formatCurrency(selectedPayroll.grossSalary)}
                    </span>
                  </div>
                </div>

                {/* Deductions */}

                <div className="rounded-xl border border-slate-700 p-5">
                  <h3 className="mb-4 text-lg font-semibold text-orange-400">
                    Deductions
                  </h3>

                  {[
                    ["PF", selectedPayroll.pfAmount],
                    ["ESI", selectedPayroll.esiAmount],
                    ["Professional Tax", selectedPayroll.professionalTaxAmount],
                    ["TDS", selectedPayroll.tdsAmount],
                    ["Loan", selectedPayroll.loanAmount],
                    ["Other Deduction", selectedPayroll.otherDeductionAmount],
                  ].map(([label, amount]) => (
                    <div
                      key={String(label)}
                      className="flex justify-between gap-3 border-b border-slate-800 py-3 text-sm"
                    >
                      <span className="text-slate-400">{label}</span>
                      <span>{formatCurrency(Number(amount || 0))}</span>
                    </div>
                  ))}

                  <div className="mt-4 flex justify-between font-bold">
                    <span>Total Deductions</span>
                    <span className="text-orange-400">
                      {formatCurrency(selectedPayroll.totalDeductions)}
                    </span>
                  </div>
                </div>

              </div>

              {/* Net Salary */}

              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-6">
                <p className="text-sm text-cyan-200">
                  Final Net Salary
                </p>

                <h2 className="mt-2 text-3xl font-bold text-cyan-300">
                  {formatCurrency(selectedPayroll.netSalary)}
                </h2>
              </div>

            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
              <Wallet className="mx-auto mb-4 text-slate-500" size={42} />

              <h2 className="text-xl font-semibold">
                No Payroll Found
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                No processed payroll is available for{" "}
                {MONTHS[selectedMonth - 1]} {selectedYear}.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}