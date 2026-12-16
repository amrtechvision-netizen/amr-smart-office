"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Eye,
  Search,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getLeaveRequests,
} from "@/services/leaveService";

import {
  LeaveRequest,
} from "@/types/leave";

export default function AdminLeaveRequestsPage() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const [requests, setRequests] =
    useState<LeaveRequest[]>([]);

  const [search, setSearch] =
    useState("");

  const [statusFilter, setStatusFilter] =
    useState<
      "All" |
      "Pending" |
      "Approved" |
      "Rejected" |
      "Cancelled"
    >("All");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!employee?.companyId) {
      setRequests([]);
      setLoading(false);
      return;
    }

    loadRequests(
      employee.companyId
    );
  }, [
    employee,
    authLoading,
  ]);

  async function loadRequests(
    companyId: string
  ) {
    try {
      setLoading(true);
      setError("");

      const data =
        await getLeaveRequests(
          companyId
        );

      setRequests(data);
    } catch (error) {
      console.error(
        "Failed to load leave requests:",
        error
      );

      setError(
        "Failed to load leave requests."
      );

      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  const filteredRequests =
    requests.filter(
      (request) => {
        const searchText =
          search
            .trim()
            .toLowerCase();

        const matchesSearch =
          !searchText ||
          request.employeeName
            ?.toLowerCase()
            .includes(searchText) ||
          request.employeeCode
            ?.toLowerCase()
            .includes(searchText) ||
          request.leaveTypeName
            ?.toLowerCase()
            .includes(searchText) ||
          request.leaveTypeCode
            ?.toLowerCase()
            .includes(searchText);

        const matchesStatus =
          statusFilter === "All" ||
          request.status ===
            statusFilter;

        return (
          matchesSearch &&
          matchesStatus
        );
      }
    );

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
    <div className="space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <h1 className="text-3xl font-bold text-white">
            Leave Requests
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Review and manage employee leave requests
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
      {/* FILTERS */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-5">

        <div className="grid gap-4 md:grid-cols-2">

          {/* SEARCH */}

          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(
                  event.target.value
                )
              }
              placeholder="Search employee, ID or leave type..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none transition focus:border-cyan-500"
            />

          </div>

          {/* STATUS */}

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(
                event.target.value as
                  | "All"
                  | "Pending"
                  | "Approved"
                  | "Rejected"
                  | "Cancelled"
              )
            }
            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
          >
            <option value="All">
              All Status
            </option>

            <option value="Pending">
              Pending
            </option>

            <option value="Approved">
              Approved
            </option>

            <option value="Rejected">
              Rejected
            </option>

            <option value="Cancelled">
              Cancelled
            </option>
          </select>

        </div>

      </div>

      {/* ================================================= */}
      {/* SUMMARY */}
      {/* ================================================= */}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

        <div className="rounded-2xl bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Total
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {requests.length}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Pending
          </p>

          <p className="mt-2 text-2xl font-bold text-yellow-400">
            {
              requests.filter(
                (request) =>
                  request.status ===
                  "Pending"
              ).length
            }
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Approved
          </p>

          <p className="mt-2 text-2xl font-bold text-green-400">
            {
              requests.filter(
                (request) =>
                  request.status ===
                  "Approved"
              ).length
            }
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 p-5">
          <p className="text-sm text-slate-400">
            Rejected
          </p>

          <p className="mt-2 text-2xl font-bold text-red-400">
            {
              requests.filter(
                (request) =>
                  request.status ===
                  "Rejected"
              ).length
            }
          </p>
        </div>

      </div>

      {/* ================================================= */}
      {/* TABLE */}
      {/* ================================================= */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        {loading ? (

          <div className="p-10 text-center text-slate-400">
            Loading leave requests...
          </div>

        ) : filteredRequests.length === 0 ? (

          <div className="p-10 text-center">

            <p className="text-lg font-semibold text-white">
              No Leave Requests Found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              There are no leave requests matching your filters.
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
                    Period
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Days
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Status
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {filteredRequests.map(
                  (request) => (
                    <tr
                      key={request.id}
                      className="border-b border-slate-800 transition hover:bg-slate-800/60"
                    >

                      {/* EMPLOYEE */}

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

                      {/* LEAVE TYPE */}

                      <td className="px-5 py-4">

                        <p className="text-white">
                          {request.leaveTypeName}
                        </p>

                        <p className="mt-1 text-xs text-cyan-400">
                          {request.leaveTypeCode}
                        </p>

                      </td>

                      {/* PERIOD */}

                      <td className="px-5 py-4">

                        <p className="text-slate-300">
                          {request.startDate}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          to {request.endDate}
                        </p>

                      </td>

                      {/* DAYS */}

                      <td className="px-5 py-4 font-semibold text-white">
                        {request.totalDays}
                      </td>

                      {/* STATUS */}

                      <td className="px-5 py-4">

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                            request.status
                          )}`}
                        >
                          {request.status}
                        </span>

                      </td>

                      {/* ACTION */}

                      <td className="px-5 py-4">

                        {request.id && (
                          <Link
                            href={`/admin/leave/requests/${request.id}`}
                            title="View Request"
                            className="inline-flex rounded-lg p-2 transition hover:bg-slate-800"
                          >
                            <Eye
                              size={19}
                              className="text-cyan-400"
                            />
                          </Link>
                        )}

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