"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Plus,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  Pencil,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getLeaveTypes,
  getLeaveRequests,
} from "@/services/leaveService";

import {
  LeaveType,
  LeaveRequest,
} from "@/types/leave";

export default function AdminLeavePage() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const [leaveTypes, setLeaveTypes] =
    useState<LeaveType[]>([]);

  const [leaveRequests, setLeaveRequests] =
    useState<LeaveRequest[]>([]);

  const [loading, setLoading] =
    useState(true);

  /*
   * =====================================================
   * LOAD LEAVE DATA
   * =====================================================
   */

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!employee?.companyId) {
      setLoading(false);
      return;
    }

    loadLeaveData(
      employee.companyId
    );
  }, [
    employee,
    authLoading,
  ]);

  async function loadLeaveData(
    companyId: string
  ) {
    try {
      setLoading(true);

      const normalizedCompanyId =
        companyId
          .trim()
          .toUpperCase();

      const [
        types,
        requests,
      ] = await Promise.all([
        getLeaveTypes(
          normalizedCompanyId
        ),
        getLeaveRequests(
          normalizedCompanyId
        ),
      ]);

      setLeaveTypes(types);
      setLeaveRequests(requests);
    } catch (error) {
      console.error(
        "Failed to load leave data:",
        error
      );

      setLeaveTypes([]);
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  }

  /*
   * =====================================================
   * COUNTS
   * =====================================================
   */

  const activeLeaveTypes =
    leaveTypes.filter(
      (leaveType) =>
        leaveType.status === "Active"
    ).length;

  const pendingRequests =
    leaveRequests.filter(
      (request) =>
        request.status === "Pending"
    ).length;

  const approvedRequests =
    leaveRequests.filter(
      (request) =>
        request.status === "Approved"
    ).length;

  const rejectedRequests =
    leaveRequests.filter(
      (request) =>
        request.status === "Rejected"
    ).length;

  /*
   * =====================================================
   * AUTH LOADING
   * =====================================================
   */

  if (authLoading) {
    return (
      <div className="p-8 text-slate-400">
        Loading...
      </div>
    );
  }

  /*
   * =====================================================
   * COMPANY NOT FOUND
   * =====================================================
   */

  if (!employee?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <p className="text-slate-400">
          Company information not found.
        </p>
      </div>
    );
  }

  /*
   * =====================================================
   * PAGE
   * =====================================================
   */

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-cyan-500/10 p-3">
              <CalendarCheck
                size={28}
                className="text-cyan-400"
              />
            </div>

            <div>
              <h1 className="text-3xl font-bold text-white">
                Leave Management
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Manage leave types and employee leave requests.
              </p>
            </div>

          </div>
        </div>

        <Link
          href="/admin/leave/types/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700"
        >
          <Plus size={20} />
          Add Leave Type
        </Link>

      </div>

      {/* ================================================= */}
      {/* SUMMARY CARDS */}
      {/* ================================================= */}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

        {/* LEAVE TYPES */}

        <div className="rounded-2xl bg-slate-900 p-5">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-slate-400">
                Active Leave Types
              </p>

              <p className="mt-2 text-3xl font-bold text-white">
                {activeLeaveTypes}
              </p>
            </div>

            <div className="rounded-xl bg-cyan-500/10 p-3">
              <CalendarCheck
                size={24}
                className="text-cyan-400"
              />
            </div>

          </div>

        </div>

        {/* PENDING */}

        <div className="rounded-2xl bg-slate-900 p-5">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-slate-400">
                Pending Requests
              </p>

              <p className="mt-2 text-3xl font-bold text-yellow-400">
                {pendingRequests}
              </p>
            </div>

            <div className="rounded-xl bg-yellow-500/10 p-3">
              <Clock
                size={24}
                className="text-yellow-400"
              />
            </div>

          </div>

        </div>

        {/* APPROVED */}

        <div className="rounded-2xl bg-slate-900 p-5">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-slate-400">
                Approved
              </p>

              <p className="mt-2 text-3xl font-bold text-green-400">
                {approvedRequests}
              </p>
            </div>

            <div className="rounded-xl bg-green-500/10 p-3">
              <CheckCircle2
                size={24}
                className="text-green-400"
              />
            </div>

          </div>

        </div>

        {/* REJECTED */}

        <div className="rounded-2xl bg-slate-900 p-5">

          <div className="flex items-center justify-between">

            <div>
              <p className="text-sm text-slate-400">
                Rejected
              </p>

              <p className="mt-2 text-3xl font-bold text-red-400">
                {rejectedRequests}
              </p>
            </div>

            <div className="rounded-xl bg-red-500/10 p-3">
              <XCircle
                size={24}
                className="text-red-400"
              />
            </div>

          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* LEAVE TYPES */}
      {/* ================================================= */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        <div className="flex flex-col gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="text-xl font-semibold text-white">
              Leave Types
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Configure leave types available for employees.
            </p>
          </div>

          <Link
            href="/admin/leave/types"
            className="text-sm font-semibold text-cyan-400 hover:text-cyan-300"
          >
            View All →
          </Link>

        </div>

        {loading ? (

          <div className="p-8 text-center text-slate-400">
            Loading leave types...
          </div>

        ) : leaveTypes.length === 0 ? (

          <div className="p-10 text-center">

            <CalendarCheck
              size={40}
              className="mx-auto text-slate-600"
            />

            <p className="mt-4 text-lg font-semibold text-white">
              No Leave Types
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Create your first leave type.
            </p>

            <Link
              href="/admin/leave/types/create"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-700"
            >
              <Plus size={18} />
              Add Leave Type
            </Link>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Name
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Code
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Days / Year
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Carry Forward
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Status
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Action
                  </th>

                </tr>

              </thead>

              <tbody>

                {leaveTypes
                  .slice(0, 5)
                  .map(
                    (leaveType) => (

                      <tr
                        key={leaveType.id}
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        <td className="px-5 py-4 font-medium text-white">
                          {leaveType.name}
                        </td>

                        <td className="px-5 py-4">

                          <span className="rounded-lg bg-slate-800 px-3 py-1 text-sm font-semibold text-cyan-400">
                            {leaveType.code}
                          </span>

                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {leaveType.days}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {leaveType.carryForward
                            ? "Yes"
                            : "No"}
                        </td>

                        <td className="px-5 py-4">

                          <span
                            className={
                              leaveType.status ===
                              "Active"
                                ? "rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400"
                                : "rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400"
                            }
                          >
                            {leaveType.status}
                          </span>

                        </td>

                        <td className="px-5 py-4">

                          <Link
                            href={`/admin/leave/types/${leaveType.id}/edit`}
                            className="inline-flex rounded-lg p-2 transition hover:bg-slate-800"
                            title="Edit"
                          >
                            <Pencil
                              size={18}
                              className="text-yellow-400"
                            />
                          </Link>

                        </td>

                      </tr>

                    )
                  )}

              </tbody>

            </table>

          </div>

        )}

      </div>

      {/* ================================================= */}
      {/* LEAVE REQUESTS */}
      {/* ================================================= */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        <div className="flex flex-col gap-3 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="text-xl font-semibold text-white">
              Leave Requests
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Review and manage employee leave requests.
            </p>
          </div>

          <Link
            href="/admin/leave/requests"
            className="text-sm font-semibold text-cyan-400 hover:text-cyan-300"
          >
            View All →
          </Link>
          <Link
  href="/admin/leave/balances"
  className="rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700"
>
  Employee Leave Balance
</Link>

        </div>

        {loading ? (

          <div className="p-8 text-center text-slate-400">
            Loading requests...
          </div>

        ) : leaveRequests.length === 0 ? (

          <div className="p-10 text-center">

            <Users
              size={40}
              className="mx-auto text-slate-600"
            />

            <p className="mt-4 text-lg font-semibold text-white">
              No Leave Requests
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Employee leave requests will appear here.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Employee
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Leave Type
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Dates
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Days
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Status
                  </th>

                </tr>

              </thead>

              <tbody>

                {leaveRequests
                  .slice(0, 5)
                  .map(
                    (request) => (

                      <tr
                        key={request.id}
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        <td className="px-5 py-4">

                          <p className="font-medium text-white">
                            {request.employeeName}
                          </p>

                          {request.employeeCode && (
                            <p className="mt-1 text-xs text-slate-500">
                              {request.employeeCode}
                            </p>
                          )}

                        </td>

                        <td className="px-5 py-4">

                          <p className="text-white">
                            {request.leaveTypeName}
                          </p>

                          <p className="mt-1 text-xs text-cyan-400">
                            {request.leaveTypeCode}
                          </p>

                        </td>

                        <td className="px-5 py-4 text-sm text-slate-300">
                          {request.startDate}
                          {" → "}
                          {request.endDate}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {request.totalDays}
                        </td>

                        <td className="px-5 py-4">

                          <span
                            className={
                              request.status ===
                              "Approved"
                                ? "rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400"
                                : request.status ===
                                  "Rejected"
                                ? "rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400"
                                : request.status ===
                                  "Cancelled"
                                ? "rounded-full bg-slate-500/20 px-3 py-1 text-xs text-slate-400"
                                : "rounded-full bg-yellow-500/20 px-3 py-1 text-xs text-yellow-400"
                            }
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

    </div>
  );
}