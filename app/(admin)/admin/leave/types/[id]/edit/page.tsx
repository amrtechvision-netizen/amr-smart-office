"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  getLeaveType,
  updateLeaveType,
} from "@/services/leaveService";

import { LeaveType } from "@/types/leave";

export default function EditLeaveTypePage() {
  const params = useParams();
  const router = useRouter();

  const leaveTypeId =
    params.id as string;

  const [leaveType, setLeaveType] =
    useState<LeaveType | null>(null);

  const [name, setName] =
    useState("");

  const [code, setCode] =
    useState("");

  const [days, setDays] =
    useState("");

  const [carryForward, setCarryForward] =
    useState(false);

  const [status, setStatus] =
    useState<
      "Active" | "Inactive"
    >("Active");

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  useEffect(() => {
    if (!leaveTypeId) {
      setLoading(false);
      return;
    }

    loadLeaveType(leaveTypeId);
  }, [leaveTypeId]);

  async function loadLeaveType(
    id: string
  ) {
    try {
      setLoading(true);
      setError("");

      const data =
        await getLeaveType(id);

      if (!data) {
        setLeaveType(null);

        setError(
          "Leave type not found."
        );

        return;
      }

      setLeaveType(data);

      setName(data.name || "");
      setCode(data.code || "");
      setDays(
        String(data.days ?? 0)
      );

      setCarryForward(
        Boolean(data.carryForward)
      );

      setStatus(
        data.status || "Active"
      );
    } catch (error) {
      console.error(
        "Failed to load leave type:",
        error
      );

      setError(
        "Failed to load leave type."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!leaveTypeId) {
      setError(
        "Leave type ID is required."
      );

      return;
    }

    if (!name.trim()) {
      setError(
        "Leave type name is required."
      );

      return;
    }

    if (!code.trim()) {
      setError(
        "Leave type code is required."
      );

      return;
    }

    const numericDays =
      Number(days);

    if (
      !Number.isFinite(
        numericDays
      ) ||
      numericDays < 0
    ) {
      setError(
        "Leave days must be a valid number."
      );

      return;
    }

    try {
      setSaving(true);

      await updateLeaveType(
        leaveTypeId,
        {
          name: name.trim(),

          code:
            code
              .trim()
              .toUpperCase(),

          days: numericDays,

          carryForward,

          status,
        }
      );

      setSuccess(
        "Leave type updated successfully."
      );

      await loadLeaveType(
        leaveTypeId
      );

      setTimeout(() => {
        router.push(
          "/admin/leave/types"
        );
      }, 800);
    } catch (error: any) {
      console.error(
        "Failed to update leave type:",
        error
      );

      setError(
        error?.message ||
          "Failed to update leave type."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-400">
          Loading leave type...
        </p>
      </div>
    );
  }

  if (!leaveType) {
    return (
      <div className="space-y-6">

        <div>
          <h1 className="text-3xl font-bold text-white">
            Leave Type Not Found
          </h1>

          {error && (
            <p className="mt-2 text-sm text-red-400">
              {error}
            </p>
          )}
        </div>

        <Link
          href="/admin/leave/types"
          className="inline-flex rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
        >
          ← Back to Leave Types
        </Link>

      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">

      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <p className="text-sm text-slate-400">
            Leave Management
          </p>

          <h1 className="mt-1 text-3xl font-bold text-white">
            Edit Leave Type
          </h1>
        </div>

        <Link
          href="/admin/leave/types"
          className="w-fit rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
        >
          ← Back
        </Link>

      </div>

      {/* ERROR */}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-4 text-sm text-green-400">
          {success}
        </div>
      )}

      {/* FORM */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <form
          onSubmit={handleSubmit}
          className="space-y-6"
        >

          {/* NAME */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Leave Type Name
            </label>

            <input
              type="text"
              value={name}
              onChange={(event) =>
                setName(
                  event.target.value
                )
              }
              disabled={saving}
              placeholder="Example: Casual Leave"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
            />

          </div>

          {/* CODE */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Leave Code
            </label>

            <input
              type="text"
              value={code}
              onChange={(event) =>
                setCode(
                  event.target.value
                )
              }
              disabled={saving}
              placeholder="Example: CL"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 uppercase text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
            />

            <p className="mt-2 text-xs text-slate-500">
              Example: CL, SL, EL
            </p>

          </div>

          {/* DAYS */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Annual Leave Days
            </label>

            <input
              type="number"
              min="0"
              step="0.5"
              value={days}
              onChange={(event) =>
                setDays(
                  event.target.value
                )
              }
              disabled={saving}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
            />

          </div>

          {/* CARRY FORWARD */}

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

            <label className="flex cursor-pointer items-center gap-3">

              <input
                type="checkbox"
                checked={carryForward}
                onChange={(event) =>
                  setCarryForward(
                    event.target.checked
                  )
                }
                disabled={saving}
                className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-cyan-600 focus:ring-cyan-500"
              />

              <div>

                <p className="font-medium text-white">
                  Allow Carry Forward
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Allow unused leave to move to the next year.
                </p>

              </div>

            </label>

          </div>

          {/* STATUS */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Status
            </label>

            <select
              value={status}
              onChange={(event) =>
                setStatus(
                  event.target.value as
                    | "Active"
                    | "Inactive"
                )
              }
              disabled={saving}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none transition focus:border-cyan-500 disabled:opacity-50"
            >

              <option value="Active">
                Active
              </option>

              <option value="Inactive">
                Inactive
              </option>

            </select>

          </div>

          {/* COMPANY */}

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">

            <p className="text-xs text-slate-500">
              Company
            </p>

            <p className="mt-1 font-medium text-slate-300">
              {leaveType.companyId}
            </p>

          </div>

          {/* BUTTONS */}

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-end">

            <Link
              href="/admin/leave/types"
              className="inline-flex items-center justify-center rounded-xl bg-slate-700 px-6 py-3 font-semibold text-white transition hover:bg-slate-600"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : "Update Leave Type"}
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}