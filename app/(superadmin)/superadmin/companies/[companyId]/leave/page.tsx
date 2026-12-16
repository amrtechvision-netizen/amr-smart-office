"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import toast from "react-hot-toast";

import {
  createLeaveType,
  getLeaveTypes,
  updateLeaveType,
} from "@/services/leaveService";

import {
  LeaveType,
  LeaveTypeStatus,
} from "@/types/leave";

export default function CompanyLeavePage() {
  const params = useParams();

  const companyId =
    params.companyId as string;

  const [leaveTypes, setLeaveTypes] =
    useState<LeaveType[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [showForm, setShowForm] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [formData, setFormData] =
    useState({
      name: "",
      code: "",
      days: 12,
      carryForward: false,
      status:
        "Active" as LeaveTypeStatus,
    });

  /*
   * =====================================================
   * LOAD LEAVE TYPES
   * =====================================================
   */

  useEffect(() => {
    if (!companyId) {
      return;
    }

    loadLeaveTypes();
  }, [companyId]);

  async function loadLeaveTypes() {
    try {
      setLoading(true);

      const normalizedCompanyId =
        companyId
          .trim()
          .toUpperCase();

      const data =
        await getLeaveTypes(
          normalizedCompanyId
        );

      setLeaveTypes(data);
    } catch (error) {
      console.error(
        "Failed to load leave types:",
        error
      );

      toast.error(
        "Failed to load leave types."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * =====================================================
   * RESET FORM
   * =====================================================
   */

  function resetForm() {
    setFormData({
      name: "",
      code: "",
      days: 12,
      carryForward: false,
      status: "Active",
    });

    setEditingId(null);
  }

  /*
   * =====================================================
   * OPEN CREATE
   * =====================================================
   */

  function handleCreate() {
    resetForm();

    setShowForm(true);
  }

  /*
   * =====================================================
   * OPEN EDIT
   * =====================================================
   */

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

    setShowForm(true);
  }

  /*
   * =====================================================
   * SAVE LEAVE TYPE
   * =====================================================
   */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setSaving(true);

      const normalizedCompanyId =
        companyId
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

      /*
       * Validation
       */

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

      /*
       * =================================================
       * EDIT
       * =================================================
       */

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

        toast.success(
          "Leave type updated successfully."
        );
      }

      /*
       * =================================================
       * CREATE
       * =================================================
       */

      else {
        await createLeaveType({
          companyId:
            normalizedCompanyId,

          name,

          code,

          days,

          carryForward:
            formData.carryForward,

          status:
            formData.status,
        });
        
        toast.success(
          "Leave type created successfully."
        );
      }

      /*
       * Refresh
       */

      await loadLeaveTypes();

      resetForm();

      setShowForm(false);
    } catch (error: any) {
      console.error(
        "Leave type save error:",
        error
      );

      toast.error(
        error?.message ||
          "Failed to save leave type."
      );
    } finally {
      setSaving(false);
    }
  }

  /*
   * =====================================================
   * TOGGLE STATUS
   * =====================================================
   */

  async function toggleStatus(
    leaveType: LeaveType
  ) {
    if (!leaveType.id) {
      return;
    }

    try {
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

      toast.success(
        `Leave type ${newStatus.toLowerCase()}.`
      );

      await loadLeaveTypes();
    } catch (error) {
      console.error(
        "Failed to update leave status:",
        error
      );

      toast.error(
        "Failed to update leave status."
      );
    }
  }

  /*
   * =====================================================
   * LOADING
   * =====================================================
   */

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-400">
          Loading leave management...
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
    <div className="mx-auto max-w-7xl space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>
            <p className="text-sm text-slate-400">
              Company Leave Management
            </p>

            <h1 className="mt-1 text-3xl font-bold text-white">
              Leave Management
            </h1>

            <p className="mt-2 text-cyan-400">
              Company ID:{" "}
              <span className="font-semibold">
                {companyId
                  .trim()
                  .toUpperCase()}
              </span>
            </p>
          </div>

          <Link
            href={`/superadmin/companies/${companyId}`}
            className="w-fit rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
          >
            ← Back to Company
          </Link>

        </div>

      </div>

      {/* ================================================= */}
      {/* SUMMARY */}
      {/* ================================================= */}

      <div className="grid gap-4 md:grid-cols-3">

        <div className="rounded-2xl bg-slate-900 p-6">
          <p className="text-sm text-slate-400">
            Total Leave Types
          </p>

          <p className="mt-2 text-4xl font-bold text-cyan-400">
            {leaveTypes.length}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 p-6">
          <p className="text-sm text-slate-400">
            Active Leave Types
          </p>

          <p className="mt-2 text-4xl font-bold text-green-400">
            {
              leaveTypes.filter(
                (item) =>
                  item.status ===
                  "Active"
              ).length
            }
          </p>
        </div>

        <div className="rounded-2xl bg-slate-900 p-6">
          <p className="text-sm text-slate-400">
            Inactive Leave Types
          </p>

          <p className="mt-2 text-4xl font-bold text-orange-400">
            {
              leaveTypes.filter(
                (item) =>
                  item.status ===
                  "Inactive"
              ).length
            }
          </p>
        </div>

      </div>

      {/* ================================================= */}
      {/* LEAVE TYPES */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>
            <h2 className="text-2xl font-semibold text-white">
              Leave Types
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Create and manage company leave policies.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700"
          >
            + Add Leave Type
          </button>

        </div>

        {/* ================================================= */}
        {/* FORM */}
        {/* ================================================= */}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="mt-6 rounded-2xl border border-slate-700 bg-slate-800 p-6"
          >

            <div className="flex items-center justify-between">

              <div>
                <h3 className="text-xl font-semibold text-white">
                  {editingId
                    ? "Edit Leave Type"
                    : "Create Leave Type"}
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  Configure leave allocation for this company.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="text-slate-400 transition hover:text-white"
              >
                ✕
              </button>

            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">

              {/* NAME */}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Leave Name
                  <span className="ml-1 text-red-500">
                    *
                  </span>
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                />
              </div>

              {/* CODE */}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Leave Code
                  <span className="ml-1 text-red-500">
                    *
                  </span>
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 uppercase text-white outline-none transition focus:border-cyan-500"
                />
              </div>

              {/* DAYS */}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Annual Leave Days
                  <span className="ml-1 text-red-500">
                    *
                  </span>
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                />
              </div>

              {/* STATUS */}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Status
                </label>

                <select
                  value={
                    formData.status
                  }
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
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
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

            <label className="mt-5 flex cursor-pointer items-center gap-3 rounded-xl border border-slate-700 bg-slate-900 p-4">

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
                        event.target
                          .checked,
                    })
                  )
                }
                className="h-5 w-5 accent-cyan-600"
              />

              <div>
                <p className="font-medium text-white">
                  Allow Carry Forward
                </p>

                <p className="text-sm text-slate-400">
                  Unused leave can be carried to the next year.
                </p>
              </div>

            </label>

            {/* ACTIONS */}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="rounded-xl bg-slate-700 px-6 py-3 font-semibold text-white transition hover:bg-slate-600"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Leave Type"
                    : "Create Leave Type"}
              </button>

            </div>

          </form>
        )}

        {/* ================================================= */}
        {/* TABLE */}
        {/* ================================================= */}

        <div className="mt-6 overflow-x-auto">

          {leaveTypes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center">

              <div className="text-4xl">
                🏖️
              </div>

              <h3 className="mt-3 text-lg font-semibold text-white">
                No Leave Types
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                Create your first leave type for this company.
              </p>

              <button
                type="button"
                onClick={handleCreate}
                className="mt-5 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-700"
              >
                + Create Leave Type
              </button>

            </div>
          ) : (
            <table className="w-full min-w-[800px]">

              <thead>
                <tr className="border-b border-slate-700 text-left">

                  <th className="px-4 py-4 text-sm font-semibold text-slate-400">
                    Leave Type
                  </th>

                  <th className="px-4 py-4 text-sm font-semibold text-slate-400">
                    Code
                  </th>

                  <th className="px-4 py-4 text-sm font-semibold text-slate-400">
                    Annual Days
                  </th>

                  <th className="px-4 py-4 text-sm font-semibold text-slate-400">
                    Carry Forward
                  </th>

                  <th className="px-4 py-4 text-sm font-semibold text-slate-400">
                    Status
                  </th>

                  <th className="px-4 py-4 text-right text-sm font-semibold text-slate-400">
                    Actions
                  </th>

                </tr>
              </thead>

              <tbody>

                {leaveTypes.map(
                  (leaveType) => (
                    <tr
                      key={
                        leaveType.id
                      }
                      className="border-b border-slate-800 transition hover:bg-slate-800/50"
                    >

                      <td className="px-4 py-5">

                        <p className="font-semibold text-white">
                          {
                            leaveType.name
                          }
                        </p>

                      </td>

                      <td className="px-4 py-5">

                        <span className="rounded-lg bg-slate-800 px-3 py-1 font-mono text-sm text-cyan-400">
                          {
                            leaveType.code
                          }
                        </span>

                      </td>

                      <td className="px-4 py-5">

                        <span className="font-semibold text-white">
                          {
                            leaveType.days
                          }
                        </span>

                        <span className="ml-1 text-sm text-slate-500">
                          days
                        </span>

                      </td>

                      <td className="px-4 py-5">

                        {leaveType.carryForward ? (
                          <span className="text-green-400">
                            Yes
                          </span>
                        ) : (
                          <span className="text-slate-500">
                            No
                          </span>
                        )}

                      </td>

                      <td className="px-4 py-5">

                        <span
                          className={
                            leaveType.status ===
                            "Active"
                              ? "rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400"
                              : "rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-400"
                          }
                        >
                          {
                            leaveType.status
                          }
                        </span>

                      </td>

                      <td className="px-4 py-5">

                        <div className="flex justify-end gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(
                                leaveType
                              )
                            }
                            className="rounded-lg bg-slate-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-slate-600"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              toggleStatus(
                                leaveType
                              )
                            }
                            className={
                              leaveType.status ===
                              "Active"
                                ? "rounded-lg bg-red-500/10 px-3 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/20"
                                : "rounded-lg bg-green-500/10 px-3 py-2 text-sm font-medium text-green-400 transition hover:bg-green-500/20"
                            }
                          >
                            {leaveType.status ===
                            "Active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                        </div>

                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>
          )}

        </div>

      </div>

      {/* ================================================= */}
      {/* FUTURE LEAVE REQUESTS */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex items-center gap-3">

          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-500/10 text-2xl">
            📋
          </div>

          <div>
            <h2 className="text-xl font-semibold text-white">
              Leave Requests
            </h2>

            <p className="text-sm text-slate-400">
              Employee leave requests will appear here.
            </p>
          </div>

        </div>

        <div className="mt-5 rounded-xl border border-dashed border-slate-700 p-6 text-center">

          <p className="text-slate-400">
            Leave request management will be enabled in the next step.
          </p>

        </div>

      </div>

    </div>
  );
}