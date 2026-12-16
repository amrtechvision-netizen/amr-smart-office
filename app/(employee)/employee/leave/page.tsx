"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock3, Send } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  createLeaveRequest,
  getEmployeeLeaveBalances,
  getEmployeeLeaveRequests,
  getLeaveTypes,
} from "@/services/leaveService";

import {
  LeaveBalance,
  LeaveRequest,
  LeaveType,
} from "@/types/leave";

export default function EmployeeLeavePage() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const [leaveTypes, setLeaveTypes] =
    useState<LeaveType[]>([]);

  const [leaveBalances, setLeaveBalances] =
    useState<LeaveBalance[]>([]);

  const [requests, setRequests] =
    useState<LeaveRequest[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [balanceLoading, setBalanceLoading] =
    useState(true);

  const [requestLoading, setRequestLoading] =
    useState(true);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [leaveTypeId, setLeaveTypeId] =
    useState("");

  const [startDate, setStartDate] =
    useState("");

  const [endDate, setEndDate] =
    useState("");

  const [totalDays, setTotalDays] =
    useState(0);

  const [reason, setReason] =
    useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (
      !employee?.companyId ||
      !employee?.id
    ) {
      setLoading(false);
      setBalanceLoading(false);
      setRequestLoading(false);
      return;
    }

    loadLeaveData(
      employee.companyId,
      employee.id
    );
  }, [
    employee,
    authLoading,
  ]);

  async function loadLeaveData(
    companyId: string,
    employeeId: string
  ) {
    try {
      setLoading(true);

      await Promise.all([
        loadLeaveTypes(companyId),
        loadLeaveBalances(
          companyId,
          employeeId
        ),
        loadLeaveRequests(
          companyId,
          employeeId
        ),
      ]);
    } catch (error) {
      console.error(
        "Failed to load leave data:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  async function loadLeaveTypes(
    companyId: string
  ) {
    try {
      const data =
        await getLeaveTypes(
          companyId
        );

      const activeTypes =
        data.filter(
          (leaveType) =>
            leaveType.status ===
            "Active"
        );

      setLeaveTypes(activeTypes);
    } catch (error) {
      console.error(
        "Failed to load leave types:",
        error
      );

      setLeaveTypes([]);
    }
  }

  async function loadLeaveBalances(
    companyId: string,
    employeeId: string
  ) {
    try {
      setBalanceLoading(true);

      const currentYear =
        new Date().getFullYear();

      const data =
        await getEmployeeLeaveBalances(
          companyId,
          employeeId,
          currentYear
        );

      setLeaveBalances(data);
    } catch (error) {
      console.error(
        "Failed to load leave balances:",
        error
      );

      setLeaveBalances([]);
    } finally {
      setBalanceLoading(false);
    }
  }

  async function loadLeaveRequests(
    companyId: string,
    employeeId: string
  ) {
    try {
      setRequestLoading(true);

      const data =
        await getEmployeeLeaveRequests(
          companyId,
          employeeId
        );

      setRequests(data);
    } catch (error) {
      console.error(
        "Failed to load leave requests:",
        error
      );

      setRequests([]);
    } finally {
      setRequestLoading(false);
    }
  }

  function calculateDays(
    start: string,
    end: string
  ) {
    if (!start || !end) {
      return 0;
    }

    const startTime =
      new Date(
        `${start}T00:00:00`
      ).getTime();

    const endTime =
      new Date(
        `${end}T00:00:00`
      ).getTime();

    if (
      Number.isNaN(startTime) ||
      Number.isNaN(endTime)
    ) {
      return 0;
    }

    if (endTime < startTime) {
      return 0;
    }

    const difference =
      endTime - startTime;

    return (
      Math.floor(
        difference /
          (1000 * 60 * 60 * 24)
      ) + 1
    );
  }

  function handleStartDateChange(
    value: string
  ) {
    setStartDate(value);

    const days =
      calculateDays(
        value,
        endDate
      );

    setTotalDays(days);
  }

  function handleEndDateChange(
    value: string
  ) {
    setEndDate(value);

    const days =
      calculateDays(
        startDate,
        value
      );

    setTotalDays(days);
  }

  function getSelectedLeaveType() {
    return leaveTypes.find(
      (leaveType) =>
        leaveType.id ===
        leaveTypeId
    );
  }

  function getSelectedBalance() {
    return leaveBalances.find(
      (balance) =>
        balance.leaveTypeId ===
        leaveTypeId
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!employee?.companyId) {
      setError(
        "Company information not found."
      );
      return;
    }

    if (!employee?.id) {
      setError(
        "Employee information not found."
      );
      return;
    }

    if (!leaveTypeId) {
      setError(
        "Please select a leave type."
      );
      return;
    }

    if (!startDate || !endDate) {
      setError(
        "Please select leave dates."
      );
      return;
    }

    if (totalDays <= 0) {
      setError(
        "Please select valid leave dates."
      );
      return;
    }

    if (!reason.trim()) {
      setError(
        "Please enter a reason for leave."
      );
      return;
    }

    const selectedLeaveType =
      getSelectedLeaveType();

    if (!selectedLeaveType) {
      setError(
        "Selected leave type not found."
      );
      return;
    }

    const selectedBalance =
      getSelectedBalance();

    /*
     * If balance exists, do not allow
     * employee to apply for more than
     * remaining balance.
     *
     * If no balance record exists,
     * admin has not allocated leave yet.
     */
    if (!selectedBalance) {
      setError(
        "Leave balance has not been assigned for this leave type."
      );
      return;
    }

    if (
      totalDays >
      selectedBalance.remainingDays
    ) {
      setError(
        `You only have ${selectedBalance.remainingDays} day(s) remaining for ${selectedLeaveType.name}.`
      );
      return;
    }

    try {
      setSubmitting(true);

      const employeeName =
        employee.fullName ||
        employee.name ||
        `${employee.firstName || ""} ${
          employee.lastName || ""
        }`.trim();

      await createLeaveRequest({
        companyId:
          employee.companyId,

        employeeId:
          employee.id,

        employeeName,

        employeeCode:
          employee.employeeId ||
          "",

        leaveTypeId:
          selectedLeaveType.id || "",

        leaveTypeName:
          selectedLeaveType.name,

        leaveTypeCode:
          selectedLeaveType.code,

        startDate,

        endDate,

        totalDays,

        reason:
          reason.trim(),

        status:
          "Pending",
      });

      setSuccess(
        "Leave request submitted successfully."
      );

      setLeaveTypeId("");
      setStartDate("");
      setEndDate("");
      setTotalDays(0);
      setReason("");

      await loadLeaveRequests(
        employee.companyId,
        employee.id
      );
    } catch (error: any) {
      console.error(
        "Failed to submit leave request:",
        error
      );

      setError(
        error?.message ||
          "Failed to submit leave request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function getStatusClass(
    status: LeaveRequest["status"]
  ) {
    if (status === "Approved") {
      return "bg-green-500/20 text-green-400";
    }

    if (status === "Rejected") {
      return "bg-red-500/20 text-red-400";
    }

    if (status === "Cancelled") {
      return "bg-slate-700 text-slate-400";
    }

    return "bg-yellow-500/20 text-yellow-400";
  }

  if (authLoading) {
    return (
      <div className="p-8 text-slate-400">
        Loading...
      </div>
    );
  }

  if (!employee?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <p className="text-slate-400">
          Company information not found.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div>
        <h1 className="text-3xl font-bold text-white">
          Leave Management
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          View your leave balance and apply for leave
        </p>
      </div>

      {/* ================================================= */}
      {/* SUCCESS */}
      {/* ================================================= */}

      {success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* ================================================= */}
      {/* ERROR */}
      {/* ================================================= */}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* ================================================= */}
      {/* LEAVE BALANCE */}
      {/* ================================================= */}

      <section className="space-y-4">

        <div>
          <h2 className="text-2xl font-bold text-white">
            Leave Balance
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Your leave balance for{" "}
            {new Date().getFullYear()}
          </p>
        </div>

        {balanceLoading ? (

          <div className="rounded-2xl bg-slate-900 p-8 text-center">
            <p className="text-slate-400">
              Loading leave balance...
            </p>
          </div>

        ) : leaveBalances.length === 0 ? (

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">

            <CalendarDays
              size={40}
              className="mx-auto text-slate-600"
            />

            <p className="mt-4 font-semibold text-white">
              No Leave Balance Assigned
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Your company admin has not assigned
              any leave balance yet.
            </p>

          </div>

        ) : (

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

            {leaveBalances.map(
              (balance) => (

                <div
                  key={balance.id}
                  className="rounded-2xl bg-slate-900 p-6"
                >

                  <div className="flex items-start justify-between">

                    <div>

                      <h3 className="text-lg font-semibold text-white">
                        {balance.leaveTypeName}
                      </h3>

                      <p className="mt-1 text-xs font-medium text-cyan-400">
                        {balance.leaveTypeCode}
                      </p>

                    </div>

                    <span className="rounded-lg bg-cyan-500/10 px-3 py-1 text-xs text-cyan-400">
                      {balance.year}
                    </span>

                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-3">

                    <div className="rounded-xl bg-slate-950 p-3 text-center">

                      <p className="text-xs text-slate-500">
                        Allocated
                      </p>

                      <p className="mt-2 text-xl font-bold text-white">
                        {balance.allocatedDays}
                      </p>

                    </div>

                    <div className="rounded-xl bg-slate-950 p-3 text-center">

                      <p className="text-xs text-slate-500">
                        Used
                      </p>

                      <p className="mt-2 text-xl font-bold text-yellow-400">
                        {balance.usedDays}
                      </p>

                    </div>

                    <div className="rounded-xl bg-slate-950 p-3 text-center">

                      <p className="text-xs text-slate-500">
                        Remaining
                      </p>

                      <p className="mt-2 text-xl font-bold text-green-400">
                        {balance.remainingDays}
                      </p>

                    </div>

                  </div>

                </div>

              )
            )}

          </div>

        )}

      </section>

      {/* ================================================= */}
      {/* APPLY LEAVE */}
      {/* ================================================= */}

      <section className="rounded-2xl bg-slate-900 p-6">

        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-cyan-500/10 p-3">
            <Send
              size={22}
              className="text-cyan-400"
            />
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white">
              Apply for Leave
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Submit a new leave request
            </p>
          </div>

        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-6"
        >

          {/* LEAVE TYPE */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Leave Type
            </label>

            <select
              value={leaveTypeId}
              onChange={(event) =>
                setLeaveTypeId(
                  event.target.value
                )
              }
              disabled={
                submitting ||
                leaveTypes.length === 0
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <option value="">
                Select Leave Type
              </option>

              {leaveTypes.map(
                (leaveType) => {

                  const balance =
                    leaveBalances.find(
                      (item) =>
                        item.leaveTypeId ===
                        leaveType.id
                    );

                  return (
                    <option
                      key={leaveType.id}
                      value={leaveType.id}
                    >
                      {leaveType.name} (
                      {leaveType.code}
                      )
                      {balance
                        ? ` - ${balance.remainingDays} remaining`
                        : " - Balance not assigned"}
                    </option>
                  );
                }
              )}

            </select>

            {leaveTypeId && (
              <p className="mt-2 text-xs text-slate-400">

                Remaining balance:{" "}

                <span className="font-semibold text-green-400">
                  {getSelectedBalance()
                    ?.remainingDays ?? 0}
                </span>

                {" "}day(s)

              </p>
            )}

          </div>

          {/* DATES */}

          <div className="grid gap-5 md:grid-cols-2">

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Start Date
              </label>

              <input
                type="date"
                value={startDate}
                min={
                  new Date()
                    .toISOString()
                    .split("T")[0]
                }
                onChange={(event) =>
                  handleStartDateChange(
                    event.target.value
                  )
                }
                disabled={submitting}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
              />

            </div>

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                End Date
              </label>

              <input
                type="date"
                value={endDate}
                min={
                  startDate ||
                  new Date()
                    .toISOString()
                    .split("T")[0]
                }
                onChange={(event) =>
                  handleEndDateChange(
                    event.target.value
                  )
                }
                disabled={submitting}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
              />

            </div>

          </div>

          {/* TOTAL DAYS */}

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">

            <div className="flex items-center justify-between">

              <div className="flex items-center gap-3">

                <Clock3
                  size={20}
                  className="text-cyan-400"
                />

                <span className="text-sm text-slate-400">
                  Total Leave Days
                </span>

              </div>

              <span className="text-2xl font-bold text-white">
                {totalDays}
              </span>

            </div>

          </div>

          {/* REASON */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Reason
            </label>

            <textarea
              value={reason}
              onChange={(event) =>
                setReason(
                  event.target.value
                )
              }
              disabled={submitting}
              rows={5}
              placeholder="Enter reason for leave..."
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
            />

          </div>

          {/* SUBMIT */}

          <div className="flex justify-end">

            <button
              type="submit"
              disabled={
                submitting ||
                leaveTypes.length === 0
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
            >

              <Send size={18} />

              {submitting
                ? "Submitting..."
                : "Submit Leave Request"}

            </button>

          </div>

        </form>

      </section>

      {/* ================================================= */}
      {/* LEAVE HISTORY */}
      {/* ================================================= */}

      <section className="space-y-4">

        <div>
          <h2 className="text-2xl font-bold text-white">
            Leave History
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Your previous leave requests
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl bg-slate-900">

          {requestLoading ? (

            <div className="p-8 text-center text-slate-400">
              Loading leave history...
            </div>

          ) : requests.length === 0 ? (

            <div className="p-8 text-center">

              <CalendarDays
                size={40}
                className="mx-auto text-slate-600"
              />

              <p className="mt-4 font-semibold text-white">
                No Leave Requests
              </p>

              <p className="mt-2 text-sm text-slate-400">
                You have not submitted any leave
                requests yet.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left">

                <thead className="border-b border-slate-700 bg-slate-800">

                  <tr>

                    <th className="px-5 py-4 text-sm text-slate-300">
                      Leave Type
                    </th>

                    <th className="px-5 py-4 text-sm text-slate-300">
                      Period
                    </th>

                    <th className="px-5 py-4 text-sm text-slate-300">
                      Days
                    </th>

                    <th className="px-5 py-4 text-sm text-slate-300">
                      Reason
                    </th>

                    <th className="px-5 py-4 text-sm text-slate-300">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {requests.map(
                    (request) => (

                      <tr
                        key={request.id}
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        <td className="px-5 py-4">

                          <p className="font-medium text-white">
                            {request.leaveTypeName}
                          </p>

                          <p className="mt-1 text-xs text-cyan-400">
                            {request.leaveTypeCode}
                          </p>

                        </td>

                        <td className="px-5 py-4">

                          <p className="text-slate-300">
                            {request.startDate}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            to {request.endDate}
                          </p>

                        </td>

                        <td className="px-5 py-4 font-semibold text-white">
                          {request.totalDays}
                        </td>

                        <td className="max-w-xs px-5 py-4">

                          <p className="truncate text-slate-300">
                            {request.reason ||
                              "-"}
                          </p>

                        </td>

                        <td className="px-5 py-4">

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                              request.status
                            )}`}
                          >
                            {request.status}
                          </span>

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          )}

        </div>

      </section>

    </div>
  );
}