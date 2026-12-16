"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  Save,
  Users,
  CalendarDays,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getLeaveTypes,
  getEmployeeLeaveBalances,
  saveEmployeeLeaveBalance,
} from "@/services/leaveService";

import {
  getEmployeesByCompany,
} from "@/services/employeeService";

import {
  LeaveBalance,
  LeaveType,
} from "@/types/leave";

import {
  Employee,
} from "@/types/employee";

export default function AdminLeaveBalancesPage() {
  const {
    employee: adminEmployee,
    loading: authLoading,
  } = useAuth();

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [leaveTypes, setLeaveTypes] =
    useState<LeaveType[]>([]);

  const [balances, setBalances] =
    useState<LeaveBalance[]>([]);

  const [selectedEmployeeId, setSelectedEmployeeId] =
    useState("");

  const [selectedYear, setSelectedYear] =
    useState(
      new Date().getFullYear()
    );

  const [allocatedValues, setAllocatedValues] =
    useState<
      Record<string, string>
    >({});

  const [loading, setLoading] =
    useState(true);

  const [balanceLoading, setBalanceLoading] =
    useState(false);

  const [savingId, setSavingId] =
    useState("");

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  /**
   * =========================================================
   * LOAD INITIAL DATA
   * =========================================================
   */

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!adminEmployee?.companyId) {
      setLoading(false);
      return;
    }

    loadInitialData(
      adminEmployee.companyId
    );
  }, [
    adminEmployee,
    authLoading,
  ]);

  async function loadInitialData(
    companyId: string
  ) {
    try {
      setLoading(true);
      setError("");

      const [
        employeeData,
        leaveTypeData,
      ] = await Promise.all([
        getEmployeesByCompany(
          companyId
        ),

        getLeaveTypes(
          companyId
        ),
      ]);

      setEmployees(
        employeeData
      );

      setLeaveTypes(
        leaveTypeData.filter(
          (leaveType) =>
            leaveType.status ===
            "Active"
        )
      );
    } catch (error) {
      console.error(
        "Failed to load leave balance data:",
        error
      );

      setError(
        "Failed to load employees or leave types."
      );
    } finally {
      setLoading(false);
    }
  }

  /**
   * =========================================================
   * EMPLOYEE NAME
   * =========================================================
   */

  function getEmployeeName(
    employee: Employee
  ) {
    const employeeData =
      employee as any;

    return (
      employeeData.fullName ||
      employeeData.name ||
      `${employeeData.firstName || ""} ${
        employeeData.lastName || ""
      }`.trim() ||
      employeeData.employeeId ||
      "Employee"
    );
  }

  /**
   * =========================================================
   * LOAD SELECTED EMPLOYEE BALANCES
   * =========================================================
   */

  useEffect(() => {
    if (
      !adminEmployee?.companyId ||
      !selectedEmployeeId
    ) {
      setBalances([]);
      setAllocatedValues({});
      return;
    }

    loadBalances(
      adminEmployee.companyId,
      selectedEmployeeId,
      selectedYear
    );
  }, [
    adminEmployee,
    selectedEmployeeId,
    selectedYear,
  ]);

  async function loadBalances(
    companyId: string,
    employeeId: string,
    year: number
  ) {
    try {
      setBalanceLoading(true);
      setError("");
      setSuccess("");

      const data =
        await getEmployeeLeaveBalances(
          companyId,
          employeeId,
          year
        );

      setBalances(data);

      const values:
        Record<string, string> = {};

      data.forEach(
        (balance) => {
          values[
            balance.leaveTypeId
          ] =
            String(
              balance.allocatedDays
            );
        }
      );

      setAllocatedValues(
        values
      );
    } catch (error) {
      console.error(
        "Failed to load employee leave balances:",
        error
      );

      setBalances([]);
      setAllocatedValues({});

      setError(
        "Failed to load employee leave balances."
      );
    } finally {
      setBalanceLoading(false);
    }
  }

  /**
   * =========================================================
   * HANDLE ALLOCATION CHANGE
   * =========================================================
   */

  function handleAllocationChange(
    leaveTypeId: string,
    value: string
  ) {
    if (
      value !== "" &&
      !/^\d*\.?\d*$/.test(value)
    ) {
      return;
    }

    setAllocatedValues(
      (previous) => ({
        ...previous,
        [leaveTypeId]:
          value,
      })
    );
  }

  /**
   * =========================================================
   * GET EXISTING BALANCE
   * =========================================================
   */

  function getExistingBalance(
    leaveTypeId: string
  ) {
    return balances.find(
      (balance) =>
        balance.leaveTypeId ===
        leaveTypeId
    );
  }

  /**
   * =========================================================
   * SAVE BALANCE
   * =========================================================
   */

  async function handleSave(
    leaveType: LeaveType
  ) {
    setError("");
    setSuccess("");

    if (
      !adminEmployee?.companyId
    ) {
      setError(
        "Company information not found."
      );
      return;
    }

    if (!selectedEmployeeId) {
      setError(
        "Please select an employee."
      );
      return;
    }

    const rawValue =
      allocatedValues[
        leaveType.id || ""
      ];

    if (
      rawValue === undefined ||
      rawValue === ""
    ) {
      setError(
        `Please enter allocated days for ${leaveType.name}.`
      );
      return;
    }

    const allocatedDays =
      Number(rawValue);

    if (
      !Number.isFinite(
        allocatedDays
      ) ||
      allocatedDays < 0
    ) {
      setError(
        `Invalid allocation for ${leaveType.name}.`
      );
      return;
    }

    const existingBalance =
      getExistingBalance(
        leaveType.id || ""
      );

    const usedDays =
      existingBalance?.usedDays ||
      0;

    if (
      allocatedDays < usedDays
    ) {
      setError(
        `${leaveType.name}: allocation cannot be less than used days (${usedDays}).`
      );
      return;
    }

    try {
      setSavingId(
        leaveType.id || ""
      );

      const selectedEmployee =
        employees.find(
          (item) =>
            item.id ===
            selectedEmployeeId
        );

      if (!selectedEmployee) {
        throw new Error(
          "Selected employee not found."
        );
      }

      await saveEmployeeLeaveBalance(
        {
          companyId:
            adminEmployee.companyId,

          employeeId:
            selectedEmployeeId,

          leaveTypeId:
            leaveType.id || "",

          leaveTypeName:
            leaveType.name,

          leaveTypeCode:
            leaveType.code,

          allocatedDays,

          usedDays,

          remainingDays:
            allocatedDays -
            usedDays,

          year:
            selectedYear,
        }
      );

      setSuccess(
        `${leaveType.name} balance saved successfully.`
      );

      await loadBalances(
        adminEmployee.companyId,
        selectedEmployeeId,
        selectedYear
      );
    } catch (error: any) {
      console.error(
        "Failed to save leave balance:",
        error
      );

      setError(
        error?.message ||
          "Failed to save leave balance."
      );
    } finally {
      setSavingId("");
    }
  }

  /**
   * =========================================================
   * LOADING
   * =========================================================
   */

  if (authLoading) {
    return (
      <div className="p-8 text-slate-400">
        Loading...
      </div>
    );
  }

  /**
   * =========================================================
   * COMPANY CHECK
   * =========================================================
   */

  if (
    !adminEmployee?.companyId
  ) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <p className="text-slate-400">
          Company information not found.
        </p>
      </div>
    );
  }

  /**
   * =========================================================
   * PAGE
   * =========================================================
   */

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>

          <h1 className="text-3xl font-bold text-white">
            Employee Leave Balance
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Allocate and manage employee leave balances
          </p>

        </div>

        <Link
          href="/admin/leave"
          className="w-fit rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
        >
          ← Leave Management
        </Link>

      </div>

      {/* ================================================= */}
      {/* ERROR */}
      {/* ================================================= */}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* ================================================= */}
      {/* SUCCESS */}
      {/* ================================================= */}

      {success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* ================================================= */}
      {/* SELECT EMPLOYEE */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-cyan-500/10 p-3">

            <Users
              size={22}
              className="text-cyan-400"
            />

          </div>

          <div>

            <h2 className="text-xl font-semibold text-white">
              Select Employee
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Select an employee to manage their leave balance.
            </p>

          </div>

        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">

          {/* EMPLOYEE */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Employee
            </label>

            <select
              value={
                selectedEmployeeId
              }
              onChange={(
                event
              ) => {
                setSelectedEmployeeId(
                  event.target.value
                );

                setError("");
                setSuccess("");
              }}
              disabled={
                loading
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <option value="">
                Select Employee
              </option>

              {employees.map(
                (item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {getEmployeeName(
                      item
                    )}
                    {" - "}
                    {item.employeeId ||
                      ""}
                  </option>
                )
              )}

            </select>

          </div>

          {/* YEAR */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Year
            </label>

            <select
              value={
                selectedYear
              }
              onChange={(
                event
              ) =>
                setSelectedYear(
                  Number(
                    event.target.value
                  )
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
            >

              <option value={2025}>
                2025
              </option>

              <option value={2026}>
                2026
              </option>

              <option value={2027}>
                2027
              </option>

            </select>

          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* BALANCE AREA */}
      {/* ================================================= */}

      {!selectedEmployeeId ? (

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">

          <CalendarDays
            size={42}
            className="mx-auto text-slate-600"
          />

          <p className="mt-4 text-lg font-semibold text-white">
            Select an Employee
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Select an employee above to manage their leave allocation.
          </p>

        </div>

      ) : balanceLoading ? (

        <div className="rounded-2xl bg-slate-900 p-10 text-center">

          <p className="text-slate-400">
            Loading leave balances...
          </p>

        </div>

      ) : leaveTypes.length === 0 ? (

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">

          <p className="text-lg font-semibold text-white">
            No Active Leave Types
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Create an active leave type before assigning employee balances.
          </p>

        </div>

      ) : (

        <div className="space-y-4">

          <div>

            <h2 className="text-2xl font-bold text-white">
              Leave Allocation
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Set the allocated leave days for {selectedYear}.
            </p>

          </div>

          <div className="grid gap-5 lg:grid-cols-2">

            {leaveTypes.map(
              (leaveType) => {

                const existingBalance =
                  getExistingBalance(
                    leaveType.id || ""
                  );

                const allocatedValue =
                  allocatedValues[
                    leaveType.id || ""
                  ] ?? "";

                const usedDays =
                  existingBalance?.usedDays ||
                  0;

                const numericAllocated =
                  allocatedValue === ""
                    ? 0
                    : Number(
                        allocatedValue
                      );

                const remainingDays =
                  Math.max(
                    0,
                    numericAllocated -
                      usedDays
                  );

                const isSaving =
                  savingId ===
                  leaveType.id;

                return (
                  <div
                    key={
                      leaveType.id
                    }
                    className="rounded-2xl bg-slate-900 p-6"
                  >

                    {/* TITLE */}

                    <div className="flex items-start justify-between gap-4">

                      <div>

                        <h3 className="text-xl font-semibold text-white">
                          {
                            leaveType.name
                          }
                        </h3>

                        <p className="mt-1 text-xs font-medium text-cyan-400">
                          {
                            leaveType.code
                          }
                        </p>

                      </div>

                      <span className="rounded-lg bg-cyan-500/10 px-3 py-1 text-xs text-cyan-400">
                        {selectedYear}
                      </span>

                    </div>

                    {/* ALLOCATION INPUT */}

                    <div className="mt-6">

                      <label className="mb-2 block text-sm font-medium text-slate-300">
                        Allocated Days
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={
                          allocatedValue
                        }
                        onChange={(
                          event
                        ) =>
                          handleAllocationChange(
                            leaveType.id ||
                              "",
                            event.target
                              .value
                          )
                        }
                        disabled={
                          isSaving
                        }
                        placeholder="Enter days"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
                      />

                      <p className="mt-2 text-xs text-slate-500">
                        Default leave type days:{" "}
                        {
                          leaveType.days
                        }
                      </p>

                    </div>

                    {/* SUMMARY */}

                    <div className="mt-5 grid grid-cols-2 gap-3">

                      <div className="rounded-xl bg-slate-950 p-4">

                        <p className="text-xs text-slate-500">
                          Used
                        </p>

                        <p className="mt-2 text-xl font-bold text-yellow-400">
                          {
                            usedDays
                          }
                        </p>

                      </div>

                      <div className="rounded-xl bg-slate-950 p-4">

                        <p className="text-xs text-slate-500">
                          Remaining
                        </p>

                        <p className="mt-2 text-xl font-bold text-green-400">
                          {
                            remainingDays
                          }
                        </p>

                      </div>

                    </div>

                    {/* SAVE */}

                    <button
                      type="button"
                      onClick={() =>
                        handleSave(
                          leaveType
                        )
                      }
                      disabled={
                        isSaving
                      }
                      className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      <Save
                        size={18}
                      />

                      {isSaving
                        ? "Saving..."
                        : existingBalance
                        ? "Update Balance"
                        : "Allocate Leave"}

                    </button>

                  </div>
                );
              }
            )}

          </div>

        </div>

      )}

    </div>
  );
}