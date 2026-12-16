"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";

import {
  createHoliday,
  deleteHoliday,
  getCompanyHolidays,
  updateHoliday,
  type Holiday,
} from "@/services/holidayService";

const HOLIDAY_TYPES = [
  "National",
  "Company",
  "Optional",
] as const;

type HolidayType =
  (typeof HOLIDAY_TYPES)[number];

export default function HolidayManagement() {
  const { employee: admin } = useAuth();

  const [holidays, setHolidays] =
    useState<Holiday[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [name, setName] =
    useState("");

  const [date, setDate] =
    useState("");

  const [type, setType] =
    useState<HolidayType>("Company");

  useEffect(() => {
    if (!admin?.companyId) {
      return;
    }

    loadHolidays();
  }, [admin?.companyId]);

  async function loadHolidays() {
    try {
      setLoading(true);

      if (!admin?.companyId) {
        return;
      }

      const data =
        await getCompanyHolidays(
          admin.companyId
        );

      const sorted =
        [...data].sort(
          (a, b) =>
            a.date.localeCompare(
              b.date
            )
        );

      setHolidays(sorted);
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load holidays"
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setName("");
    setDate("");
    setType("Company");
    setEditingId(null);
  }

  function handleEdit(
    holiday: Holiday
  ) {
    setEditingId(
      holiday.id || null
    );

    setName(
      holiday.name || ""
    );

    setDate(
      holiday.date || ""
    );

    setType(
      holiday.type || "Company"
    );

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleSubmit(
    event: React.FormEvent
  ) {
    event.preventDefault();

    if (!admin?.companyId) {
      toast.error(
        "Company information missing"
      );

      return;
    }

    if (!name.trim()) {
      toast.error(
        "Holiday name is required"
      );

      return;
    }

    if (!date) {
      toast.error(
        "Holiday date is required"
      );

      return;
    }

    try {
      setSaving(true);

      /* =====================================================
         UPDATE EXISTING HOLIDAY

         updateHoliday() will update the document
         inside the holidays collection.
      ===================================================== */

      if (editingId) {
        await updateHoliday(
          editingId,
          {
            name: name.trim(),
            date,
            type,
          }
        );

        toast.success(
          "Holiday updated successfully"
        );
      }

      /* =====================================================
         CREATE NEW HOLIDAY

         createHoliday() will create the document
         inside the holidays collection.
      ===================================================== */

      else {
        await createHoliday({
          companyId:
            admin.companyId,

          name:
            name.trim(),

          date,

          type,
        });

        toast.success(
          "Holiday added successfully"
        );
      }

      resetForm();

      await loadHolidays();
    } catch (error: any) {
      console.error(error);

      toast.error(
        error?.message ||
          "Failed to save holiday"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(
    holiday: Holiday
  ) {
    if (!holiday.id) {
      return;
    }

    const confirmed =
      window.confirm(
        `Delete "${holiday.name}" holiday?`
      );

    if (!confirmed) {
      return;
    }

    try {
      await deleteHoliday(
        holiday.id
      );

      toast.success(
        "Holiday deleted successfully"
      );

      if (
        editingId ===
        holiday.id
      ) {
        resetForm();
      }

      await loadHolidays();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to delete holiday"
      );
    }
  }

  async function handleToggleStatus(
    holiday: Holiday
  ) {
    if (!holiday.id) {
      return;
    }

    try {
      const newStatus =
        holiday.status === "Active"
          ? "Inactive"
          : "Active";

      await updateHoliday(
        holiday.id,
        {
          status: newStatus,
        }
      );

      toast.success(
        newStatus === "Active"
          ? "Holiday activated"
          : "Holiday deactivated"
      );

      await loadHolidays();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to update holiday status"
      );
    }
  }

  function formatDate(
    value: string
  ) {
    if (!value) {
      return "-";
    }

    const parts =
      value.split("-");

    if (parts.length !== 3) {
      return value;
    }

    const year =
      Number(parts[0]);

    const month =
      Number(parts[1]) - 1;

    const day =
      Number(parts[2]);

    const localDate =
      new Date(
        year,
        month,
        day
      );

    return localDate.toLocaleDateString(
      "en-US",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  }

  return (
    <div className="space-y-6">

      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="text-xl font-bold text-white">
          Holiday Management
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Add and manage company holidays.
          Active holidays will be used by
          monthly attendance.
        </p>

      </div>

      {/* =====================================================
          ADD / EDIT HOLIDAY
      ===================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-5">

          <h3 className="text-lg font-semibold text-white">
            {editingId
              ? "Edit Holiday"
              : "Add Holiday"}
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            {editingId
              ? "Update the selected holiday."
              : "Create a new holiday for your company."}
          </p>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          <div className="grid gap-5 md:grid-cols-3">

            {/* =================================================
                HOLIDAY NAME
            ================================================= */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Holiday Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(event) =>
                  setName(
                    event.target.value
                  )
                }
                placeholder="Example: Independence Day"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none transition focus:border-cyan-500"
              />

            </div>

            {/* =================================================
                HOLIDAY DATE
            ================================================= */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Holiday Date
              </label>

              <input
                type="date"
                value={date}
                onChange={(event) =>
                  setDate(
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none transition focus:border-cyan-500"
              />

            </div>

            {/* =================================================
                HOLIDAY TYPE
            ================================================= */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Holiday Type
              </label>

              <select
                value={type}
                onChange={(event) =>
                  setType(
                    event.target.value as HolidayType
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none transition focus:border-cyan-500"
              >

                {HOLIDAY_TYPES.map(
                  (item) => (
                    <option
                      key={item}
                      value={item}
                    >
                      {item}
                    </option>
                  )
                )}

              </select>

            </div>

          </div>

          {/* =================================================
              BUTTONS
          ================================================= */}

          <div className="flex flex-wrap gap-3">

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                ? "Update Holiday"
                : "Add Holiday"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-xl bg-slate-700 px-6 py-3 font-semibold text-white transition hover:bg-slate-600 disabled:opacity-50"
              >
                Cancel
              </button>
            )}

          </div>

        </form>

      </div>

      {/* =====================================================
          HOLIDAY LIST
      ===================================================== */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-5">

          <h3 className="text-lg font-semibold text-white">
            Company Holidays
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            Holidays configured for your company.
          </p>

        </div>

        {/* ===================================================
            LOADING
        =================================================== */}

        {loading ? (
          <div className="rounded-xl bg-slate-950 p-8 text-center text-slate-400">
            Loading holidays...
          </div>
        )

        /* ===================================================
           EMPTY
        =================================================== */

        : holidays.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-8 text-center">

            <p className="font-medium text-slate-300">
              No holidays added yet.
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Add your first company holiday above.
            </p>

          </div>
        )

        /* ===================================================
           LIST
        =================================================== */

        : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[750px] border-collapse">

              <thead>

                <tr className="border-b border-slate-700 text-left text-sm text-slate-400">

                  <th className="px-4 py-4">
                    Holiday
                  </th>

                  <th className="px-4 py-4">
                    Date
                  </th>

                  <th className="px-4 py-4">
                    Type
                  </th>

                  <th className="px-4 py-4">
                    Status
                  </th>

                  <th className="px-4 py-4 text-right">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {holidays.map(
                  (holiday) => (

                    <tr
                      key={
                        holiday.id
                      }
                      className="border-b border-slate-800 transition hover:bg-slate-800/50"
                    >

                      {/* HOLIDAY */}

                      <td className="px-4 py-4">

                        <p className="font-semibold text-white">
                          {holiday.name}
                        </p>

                      </td>

                      {/* DATE */}

                      <td className="px-4 py-4 text-slate-300">
                        {formatDate(
                          holiday.date
                        )}
                      </td>

                      {/* TYPE */}

                      <td className="px-4 py-4">

                        <span className="rounded-full border border-cyan-900 bg-cyan-950/40 px-3 py-1 text-xs font-semibold text-cyan-400">
                          {holiday.type}
                        </span>

                      </td>

                      {/* STATUS */}

                      <td className="px-4 py-4">

                        <button
                          type="button"
                          onClick={() =>
                            handleToggleStatus(
                              holiday
                            )
                          }
                          className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                            holiday.status ===
                            "Active"
                              ? "border-green-900 bg-green-950/40 text-green-400 hover:bg-green-900/40"
                              : "border-slate-700 bg-slate-800 text-slate-400 hover:bg-slate-700"
                          }`}
                        >
                          {holiday.status}
                        </button>

                      </td>

                      {/* ACTIONS */}

                      <td className="px-4 py-4">

                        <div className="flex justify-end gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(
                                holiday
                              )
                            }
                            className="rounded-lg bg-slate-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-600"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(
                                holiday
                              )
                            }
                            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700"
                          >
                            Delete
                          </button>

                        </div>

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