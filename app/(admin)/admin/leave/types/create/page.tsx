"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import { createLeaveType } from "@/services/leaveService";

export default function CreateLeaveTypePage() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const router = useRouter();

  const [formData, setFormData] =
    useState({
      name: "",
      code: "",
      days: 0,
      carryForward: false,
      status: "Active" as
        | "Active"
        | "Inactive",
    });

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  function handleChange(
    field: string,
    value: string | number | boolean
  ) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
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

    try {
      setSaving(true);

      const companyId =
        employee.companyId
          .trim()
          .toUpperCase();

      const name =
        formData.name.trim();

      const code =
        formData.code
          .trim()
          .toUpperCase();

      const days =
        Number(formData.days);

      if (!name) {
        throw new Error(
          "Leave type name is required."
        );
      }

      if (!code) {
        throw new Error(
          "Leave type code is required."
        );
      }

      if (
        !Number.isFinite(days) ||
        days < 0
      ) {
        throw new Error(
          "Leave days must be a valid number."
        );
      }

      await createLeaveType({
        companyId,

        name,

        code,

        days,

        carryForward:
          formData.carryForward,

        status:
          formData.status,
      });

      setSuccess(
        "Leave type created successfully."
      );

      setTimeout(() => {
        router.push(
          "/admin/leave/types"
        );
      }, 800);
    } catch (error: any) {
      console.error(
        "Failed to create leave type:",
        error
      );

      setError(
        error?.message ||
          "Failed to create leave type."
      );
    } finally {
      setSaving(false);
    }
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
    <div className="mx-auto max-w-3xl space-y-6">

      {/* HEADER */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex items-center gap-3">

            <div className="rounded-xl bg-cyan-500/10 p-3">
              <CalendarCheck
                size={27}
                className="text-cyan-400"
              />
            </div>

            <div>

              <p className="text-sm text-slate-400">
                Leave Management
              </p>

              <h1 className="mt-1 text-3xl font-bold text-white">
                Add Leave Type
              </h1>

            </div>

          </div>

          <Link
            href="/admin/leave/types"
            className="rounded-xl bg-slate-700 px-5 py-3 text-center font-semibold text-white transition hover:bg-slate-600"
          >
            ← Back
          </Link>

        </div>

      </div>

      {/* FORM */}

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >

        <div className="rounded-2xl bg-slate-900 p-6">

          <h2 className="text-xl font-semibold text-white">
            Leave Type Information
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Configure the leave available for employees.
          </p>

          <div className="mt-6 space-y-5">

            {/* NAME */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Leave Type Name
              </label>

              <input
                type="text"
                value={formData.name}
                onChange={(event) =>
                  handleChange(
                    "name",
                    event.target.value
                  )
                }
                placeholder="Example: Casual Leave"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              />

              <p className="mt-1 text-xs text-slate-500">
                Example: Casual Leave, Sick Leave, Earned Leave
              </p>

            </div>

            {/* CODE */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Leave Code
              </label>

              <input
                type="text"
                value={formData.code}
                onChange={(event) =>
                  handleChange(
                    "code",
                    event.target.value
                      .toUpperCase()
                  )
                }
                placeholder="Example: CL"
                maxLength={10}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 uppercase text-white outline-none transition focus:border-cyan-500"
              />

              <p className="mt-1 text-xs text-slate-500">
                Short unique code, for example CL, SL or EL.
              </p>

            </div>

            {/* DAYS */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Leave Days Per Year
              </label>

              <input
                type="number"
                min="0"
                step="0.5"
                value={formData.days}
                onChange={(event) =>
                  handleChange(
                    "days",
                    Number(
                      event.target.value
                    )
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              />

              <p className="mt-1 text-xs text-slate-500">
                Number of leaves allocated per year.
              </p>

            </div>

            {/* CARRY FORWARD */}

            <div className="rounded-xl border border-slate-700 bg-slate-800 p-4">

              <label className="flex cursor-pointer items-start gap-3">

                <input
                  type="checkbox"
                  checked={
                    formData.carryForward
                  }
                  onChange={(event) =>
                    handleChange(
                      "carryForward",
                      event.target.checked
                    )
                  }
                  className="mt-1 h-5 w-5 rounded border-slate-600 bg-slate-700 text-cyan-600 focus:ring-cyan-500"
                />

                <div>

                  <p className="font-medium text-white">
                    Allow Carry Forward
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    Allow unused leaves to move to the next year.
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
                value={formData.status}
                onChange={(event) =>
                  handleChange(
                    "status",
                    event.target.value as
                      | "Active"
                      | "Inactive"
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              >

                <option value="Active">
                  Active
                </option>

                <option value="Inactive">
                  Inactive
                </option>

              </select>

            </div>

          </div>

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

        {/* ACTIONS */}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

          <Link
            href="/admin/leave/types"
            className="rounded-xl bg-slate-700 px-6 py-3 text-center font-semibold text-white transition hover:bg-slate-600"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Creating..."
              : "Create Leave Type"}
          </button>

        </div>

      </form>

    </div>
  );
}