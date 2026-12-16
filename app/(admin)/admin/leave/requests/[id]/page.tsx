"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useParams } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

import {
  getLeaveRequests,
  updateLeaveRequestStatus,
} from "@/services/leaveService";

import {
  LeaveRequest,
} from "@/types/leave";

export default function AdminLeaveRequestDetailsPage() {
  const params = useParams();

  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const requestId =
    params.id as string;

  const [request, setRequest] =
    useState<LeaveRequest | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [comment, setComment] =
    useState("");

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (
      !employee?.companyId ||
      !requestId
    ) {
      setLoading(false);
      return;
    }

    loadRequest(
      employee.companyId,
      requestId
    );
  }, [
    employee,
    authLoading,
    requestId,
  ]);

  async function loadRequest(
    companyId: string,
    id: string
  ) {
    try {
      setLoading(true);
      setError("");

      const requests =
        await getLeaveRequests(
          companyId
        );

      const found =
        requests.find(
          (item) =>
            item.id === id
        );

      if (!found) {
        setRequest(null);

        setError(
          "Leave request not found."
        );

        return;
      }

      setRequest(found);

      setComment(
        found.adminComment || ""
      );
    } catch (error) {
      console.error(
        "Failed to load leave request:",
        error
      );

      setError(
        "Failed to load leave request."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusUpdate(
    status:
      | "Approved"
      | "Rejected"
  ) {
    if (!request?.id) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateLeaveRequestStatus(
        request.id,
        status,
        {
          adminId:
            employee?.id || "",

          adminName:
            employee?.fullName ||
            employee?.name ||
            `${employee?.firstName || ""} ${
              employee?.lastName || ""
            }`.trim(),

          comment:
            comment.trim(),
        }
      );

      setSuccess(
        `Leave request ${status.toLowerCase()} successfully.`
      );

      /*
       * Refresh request
       */

      if (employee?.companyId) {
        await loadRequest(
          employee.companyId,
          request.id
        );
      }
    } catch (error: any) {
      console.error(
        "Failed to update leave request:",
        error
      );

      setError(
        error?.message ||
          "Failed to update leave request."
      );
    } finally {
      setSaving(false);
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

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-400">
          Loading leave request...
        </p>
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

  if (!request) {
    return (
      <div className="space-y-5">

        <div className="rounded-2xl bg-slate-900 p-8 text-center">

          <h1 className="text-2xl font-bold text-white">
            Leave Request Not Found
          </h1>

          {error && (
            <p className="mt-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <Link
            href="/admin/leave/requests"
            className="mt-6 inline-block rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white hover:bg-slate-600"
          >
            ← Back to Requests
          </Link>

        </div>

      </div>
    );
  }

  const canTakeAction =
    request.status === "Pending";

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <p className="text-sm text-slate-400">
            Leave Management
          </p>

          <h1 className="mt-1 text-3xl font-bold text-white">
            Leave Request
          </h1>
        </div>

        <Link
          href="/admin/leave/requests"
          className="w-fit rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
        >
          ← Back
        </Link>

      </div>

      {/* ================================================= */}
      {/* SUCCESS / ERROR */}
      {/* ================================================= */}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* ================================================= */}
      {/* STATUS */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <p className="text-sm text-slate-400">
              Current Status
            </p>

            <span
              className={`mt-2 inline-block rounded-full px-4 py-2 text-sm font-semibold ${getStatusClass(
                request.status
              )}`}
            >
              {request.status}
            </span>
          </div>

          <div className="text-left sm:text-right">

            <p className="text-sm text-slate-500">
              Request ID
            </p>

            <p className="mt-1 break-all text-sm text-slate-300">
              {request.id}
            </p>

          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* EMPLOYEE */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="text-xl font-semibold text-white">
          Employee Information
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-2">

          <div>
            <p className="text-sm text-slate-500">
              Employee Name
            </p>

            <p className="mt-1 text-white">
              {request.employeeName}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Employee ID
            </p>

            <p className="mt-1 text-white">
              {request.employeeCode || "-"}
            </p>
          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* LEAVE DETAILS */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="text-xl font-semibold text-white">
          Leave Details
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-2">

          <div>
            <p className="text-sm text-slate-500">
              Leave Type
            </p>

            <p className="mt-1 text-white">
              {request.leaveTypeName}
            </p>

            <p className="mt-1 text-xs text-cyan-400">
              {request.leaveTypeCode}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Total Days
            </p>

            <p className="mt-1 text-xl font-semibold text-white">
              {request.totalDays}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Start Date
            </p>

            <p className="mt-1 text-white">
              {request.startDate}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">
              End Date
            </p>

            <p className="mt-1 text-white">
              {request.endDate}
            </p>
          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* REASON */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="text-xl font-semibold text-white">
          Employee Reason
        </h2>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950 p-4">

          <p className="whitespace-pre-wrap text-slate-300">
            {request.reason || "No reason provided."}
          </p>

        </div>

      </div>

      {/* ================================================= */}
      {/* ADMIN COMMENT */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="text-xl font-semibold text-white">
          Admin Comment
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Add an optional comment before approving or rejecting.
        </p>

        <textarea
          value={comment}
          onChange={(event) =>
            setComment(
              event.target.value
            )
          }
          disabled={!canTakeAction || saving}
          rows={4}
          placeholder="Write admin comment..."
          className="mt-5 w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-50"
        />

      </div>

      {/* ================================================= */}
      {/* ACTIONS */}
      {/* ================================================= */}

      {canTakeAction && (
        <div className="rounded-2xl bg-slate-900 p-6">

          <h2 className="text-xl font-semibold text-white">
            Review Request
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Approve or reject this employee leave request.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                handleStatusUpdate(
                  "Approved"
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={19} />

              {saving
                ? "Processing..."
                : "Approve Leave"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                handleStatusUpdate(
                  "Rejected"
                )
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={19} />

              {saving
                ? "Processing..."
                : "Reject Leave"}
            </button>

          </div>

        </div>
      )}

      {/* ================================================= */}
      {/* APPROVAL HISTORY */}
      {/* ================================================= */}

      {(request.approvedByName ||
        request.rejectedByName) && (
        <div className="rounded-2xl bg-slate-900 p-6">

          <h2 className="text-xl font-semibold text-white">
            Review Information
          </h2>

          <div className="mt-5 space-y-4">

            {request.approvedByName && (
              <div>
                <p className="text-sm text-slate-500">
                  Approved By
                </p>

                <p className="mt-1 text-green-400">
                  {request.approvedByName}
                </p>
              </div>
            )}

            {request.rejectedByName && (
              <div>
                <p className="text-sm text-slate-500">
                  Rejected By
                </p>

                <p className="mt-1 text-red-400">
                  {request.rejectedByName}
                </p>
              </div>
            )}

            {request.adminComment && (
              <div>
                <p className="text-sm text-slate-500">
                  Admin Comment
                </p>

                <p className="mt-1 whitespace-pre-wrap text-slate-300">
                  {request.adminComment}
                </p>
              </div>
            )}

          </div>

        </div>
      )}

    </div>
  );
}