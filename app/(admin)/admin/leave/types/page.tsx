"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  ArrowLeft,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  createLeaveType,
  getLeaveTypes,
  updateLeaveType,
} from "@/services/leaveService";

import {
  LeaveType,
  LeaveTypeStatus,
} from "@/types/leave";

export default function AdminLeaveTypesPage() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const [leaveTypes, setLeaveTypes] =
    useState<LeaveType[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [formData, setFormData] =
    useState({
      name: "",
      code: "",
      days: 0,
      carryForward: false,
      status: "Active" as LeaveTypeStatus,
    });

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!employee?.companyId) {
      setLeaveTypes([]);
      setLoading(false);
      return;
    }

    loadLeaveTypes(
      employee.companyId
    );
  }, [
    employee,
    authLoading,
  ]);

  async function loadLeaveTypes(
    companyId: string
  ) {
    try {
      setLoading(true);
      setError("");

      const data =
        await getLeaveTypes(
          companyId
        );

      setLeaveTypes(data);
    } catch (error) {
      console.error(
        "Failed to load leave types:",
        error
      );

      setError(
        "Failed to load leave types."
      );

      setLeaveTypes([]);
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setFormData({
      name: "",
      code: "",
      days: 0,
      carryForward: false,
      status: "Active",
    });

    setEditingId(null);
    setError("");
  }

  function handleEdit(
    leaveType: LeaveType
  ) {
    setEditingId(
      leaveType.id || null
    );

    setFormData({
      name:
        leaveType.name || "",

      code:
        leaveType.code || "",

      days:
        Number(
          leaveType.days || 0
        ),

      carryForward:
        Boolean(
          leaveType.carryForward
        ),

      status:
        leaveType.status ||
        "Active",
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!employee?.companyId) {
      setError(
        "Company information not found."
      );

      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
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

      if (editingId) {
        await updateLeaveType(
          editingId,
          {
            name,
            code,
            days,
            carryForward:
              formData.carryForward,
            status:
              formData.status,
          }
        );

        setSuccess(
          "Leave type updated successfully."
        );
      } else {
        await createLeaveType({
          companyId:
            employee.companyId,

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
      }

      await loadLeaveTypes(
        employee.companyId
      );

      resetForm();
    } catch (error: any) {
      console.error(
        "Failed to save leave type:",
        error
      );

      setError(
        error?.message ||
          "Failed to save leave type."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(
    leaveType: LeaveType
  ) {
    if (!leaveType.id) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const newStatus =
        leaveType.status ===
        "Active"
          ? "Inactive"
          : "Active";

      await updateLeaveType(
        leaveType.id,
        {
          status: newStatus,
        }
      );

      setLeaveTypes(
        (previous) =>
          previous.map(
            (item) =>
              item.id ===
              leaveType.id
                ? {
                    ...item,
                    status:
                      newStatus,
                  }
                : item
          )
      );

      setSuccess(
        `Leave type marked ${newStatus.toLowerCase()}.`
      );
    } catch (error: any) {
      console.error(
        "Failed to update leave type status:",
        error
      );

      setError(
        error?.message ||
          "Failed to update leave type."
      );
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
    <div className="mx-auto max-w-6xl space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <div className="mb-2">
            <Link
              href="/admin/leave"
              className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
            >
              <ArrowLeft size={16} />
              Back to Leave
            </Link>
          </div>

          <h1 className="text-3xl font-bold text-white">
            Leave Types
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Create and manage leave types for your company.
          </p>
        </div>

      </div>

      {/* ================================================= */}
      {/* MESSAGES */}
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
      {/* CREATE / EDIT FORM */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex items-center justify-between">

          <div>
            <h2 className="text-xl font-semibold text-white">
              {editingId
                ? "Edit Leave Type"
                : "Add Leave Type"}
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Define the leave allocation and rules.
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl bg-slate-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-600"
            >
              Cancel Edit
            </button>
          )}

        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-6"
        >

          <div className="grid gap-5 md:grid-cols-2">

            {/* NAME */}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Leave Type Name
              </label>

              <input
                type="text"
                value={formData.name}
                onChange={(event) =>
                  setFormData(
                    (previous) => ({
                      ...previous,
                      name:
                        event.target.value,
                    })
                  )
                }
                placeholder="Casual Leave"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              />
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
                  setFormData(
                    (previous) => ({
                      ...previous,
                      code:
                        event.target.value.toUpperCase(),
                    })
                  )
                }
                placeholder="CL"
                maxLength={10}
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white uppercase outline-none transition focus:border-cyan-500"
              />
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
                value={formData.days}
                onChange={(event) =>
                  setFormData(
                    (previous) => ({
                      ...previous,
                      days:
                        Number(
                          event.target.value
                        ),
                    })
                  )
                }
                placeholder="12"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              />
            </div>

            {/* STATUS */}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-300">
                Status
              </label>

              <select
                value={formData.status}
                onChange={(event) =>
                  setFormData(
                    (previous) => ({
                      ...previous,
                      status:
                        event.target
                          .value as LeaveTypeStatus,
                    })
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

          {/* CARRY FORWARD */}

          <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 p-4">

            <input
              type="checkbox"
              checked={
                formData.carryForward
              }
              onChange={(event) =>
                setFormData(
                  (previous) => ({
                    ...previous,
                    carryForward:
                      event.target.checked,
                  })
                )
              }
              className="h-5 w-5 accent-cyan-600"
            />

            <div>
              <p className="font-medium text-white">
                Allow Carry Forward
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Unused leaves can be carried to the next year.
              </p>
            </div>

          </label>

          {/* BUTTON */}

          <div className="mt-6 flex justify-end">

            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={19} />

              {saving
                ? "Saving..."
                : editingId
                ? "Update Leave Type"
                : "Create Leave Type"}
            </button>

          </div>

        </form>

      </div>

      {/* ================================================= */}
      {/* LEAVE TYPES TABLE */}
      {/* ================================================= */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        <div className="border-b border-slate-800 px-6 py-5">

          <h2 className="text-xl font-semibold text-white">
            Company Leave Types
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            {leaveTypes.length} leave type
            {leaveTypes.length === 1
              ? ""
              : "s"} configured.
          </p>

        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Loading leave types...
          </div>
        ) : leaveTypes.length === 0 ? (
          <div className="p-10 text-center">

            <p className="text-lg font-semibold text-white">
              No Leave Types Found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Create your first leave type above.
            </p>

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
                    Annual Days
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Carry Forward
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

                {leaveTypes.map(
                  (leaveType) => (
                    <tr
                      key={leaveType.id}
                      className="border-b border-slate-800 transition hover:bg-slate-800/60"
                    >

                      <td className="px-5 py-4 font-medium text-white">
                        {leaveType.name}
                      </td>

                      <td className="px-5 py-4">

                        <span className="rounded-lg bg-cyan-500/10 px-3 py-1 text-sm font-semibold text-cyan-400">
                          {leaveType.code}
                        </span>

                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {leaveType.days}
                      </td>

                      <td className="px-5 py-4">

                        <span
                          className={
                            leaveType.carryForward
                              ? "rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400"
                              : "rounded-full bg-slate-700 px-3 py-1 text-xs text-slate-400"
                          }
                        >
                          {leaveType.carryForward
                            ? "Yes"
                            : "No"}
                        </span>

                      </td>

                      <td className="px-5 py-4">

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleStatus(
                              leaveType
                            )
                          }
                          className={
                            leaveType.status ===
                            "Active"
                              ? "rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400"
                              : "rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400"
                          }
                        >
                          {leaveType.status}
                        </button>

                      </td>

                      <td className="px-5 py-4">

                        <button
                          type="button"
                          onClick={() =>
                            handleEdit(
                              leaveType
                            )
                          }
                          title="Edit"
                          className="rounded-lg p-2 transition hover:bg-slate-800"
                        >
                          <Pencil
                            size={19}
                            className="text-yellow-400"
                          />
                        </button>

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