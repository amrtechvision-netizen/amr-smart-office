"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Trash2, Plus, X } from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getCompanyShifts,
  createShift,
  updateShift,
  deleteShift,
} from "@/services/shiftService";

export default function ShiftManagement() {
  const { employee: admin } = useAuth();

  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [name, setName] = useState("");
  const [startTime, setStartTime] =
    useState("09:00");
  const [endTime, setEndTime] =
    useState("18:00");
  const [gracePeriod, setGracePeriod] =
    useState("15");
  const [breakDuration, setBreakDuration] =
    useState("60");

  useEffect(() => {
    if (!admin?.companyId) return;

    loadShifts();
  }, [admin?.companyId]);

  async function loadShifts() {
    if (!admin?.companyId) return;

    try {
      setLoading(true);

      const data =
        await getCompanyShifts(
          admin.companyId
        );

      setShifts(data);
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load shifts"
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setName("");
    setStartTime("09:00");
    setEndTime("18:00");
    setGracePeriod("15");
    setBreakDuration("60");

    setEditingId(null);
    setShowForm(false);
  }

  function handleEdit(shift: any) {
    setEditingId(shift.id);

    setName(shift.name || "");

    setStartTime(
      shift.startTime || "09:00"
    );

    setEndTime(
      shift.endTime || "18:00"
    );

    setGracePeriod(
      String(shift.gracePeriod ?? 15)
    );

    setBreakDuration(
      String(shift.breakDuration ?? 60)
    );

    setShowForm(true);
  }

  async function handleSubmit(
    e: React.FormEvent
  ) {
    e.preventDefault();

    if (!admin?.companyId) {
      toast.error(
        "Company information missing"
      );
      return;
    }

    if (!name.trim()) {
      toast.error(
        "Shift name is required"
      );
      return;
    }

    if (!startTime || !endTime) {
      toast.error(
        "Start and end time are required"
      );
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await updateShift(
          editingId,
          {
            name: name.trim(),
            startTime,
            endTime,
            gracePeriod:
              Number(gracePeriod),
            breakDuration:
              Number(breakDuration),
          }
        );

        toast.success(
          "Shift updated successfully"
        );
      } else {
        await createShift({
          companyId:
            admin.companyId,

          name: name.trim(),

          startTime,

          endTime,

          gracePeriod:
            Number(gracePeriod),

          breakDuration:
            Number(breakDuration),
        });

        toast.success(
          "Shift created successfully"
        );
      }

      resetForm();

      await loadShifts();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to save shift"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(
    shiftId: string
  ) {
    const confirmed =
      window.confirm(
        "Delete this shift?"
      );

    if (!confirmed) return;

    try {
      await deleteShift(shiftId);

      toast.success(
        "Shift deleted successfully"
      );

      await loadShifts();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to delete shift"
      );
    }
  }

  async function handleToggleStatus(
    shift: any
  ) {
    try {
      await updateShift(
        shift.id,
        {
          status:
            shift.status === "Active"
              ? "Inactive"
              : "Active",
        }
      );

      toast.success(
        "Shift status updated"
      );

      await loadShifts();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to update status"
      );
    }
  }

  if (!admin?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6 text-red-400">
        Company information not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-3xl font-bold">
            Shift Management
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Create and manage employee work shifts.
          </p>
        </div>

        <button
          onClick={() =>
            setShowForm(true)
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold hover:bg-cyan-700"
        >
          <Plus size={18} />

          Create Shift
        </button>

      </div>

      {/* Create / Edit Form */}

      {showForm && (
        <div className="rounded-2xl bg-slate-900 p-6">

          <div className="mb-6 flex items-center justify-between">

            <h2 className="text-xl font-bold">
              {editingId
                ? "Edit Shift"
                : "Create Shift"}
            </h2>

            <button
              onClick={resetForm}
              className="text-slate-400 hover:text-white"
            >
              <X size={22} />
            </button>

          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Shift Name */}

            <div>

              <label className="mb-2 block text-sm font-medium">
                Shift Name
              </label>

              <input
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Example: General Shift"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
              />

            </div>

            {/* Times */}

            <div className="grid gap-5 md:grid-cols-2">

              <div>

                <label className="mb-2 block text-sm font-medium">
                  Start Time
                </label>

                <input
                  type="time"
                  value={startTime}
                  onChange={(e) =>
                    setStartTime(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
                />

              </div>

              <div>

                <label className="mb-2 block text-sm font-medium">
                  End Time
                </label>

                <input
                  type="time"
                  value={endTime}
                  onChange={(e) =>
                    setEndTime(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
                />

              </div>

            </div>

            {/* Grace + Break */}

            <div className="grid gap-5 md:grid-cols-2">

              <div>

                <label className="mb-2 block text-sm font-medium">
                  Grace Period
                  <span className="ml-1 text-slate-500">
                    (minutes)
                  </span>
                </label>

                <input
                  type="number"
                  min="0"
                  value={gracePeriod}
                  onChange={(e) =>
                    setGracePeriod(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
                />

              </div>

              <div>

                <label className="mb-2 block text-sm font-medium">
                  Break Duration
                  <span className="ml-1 text-slate-500">
                    (minutes)
                  </span>
                </label>

                <input
                  type="number"
                  min="0"
                  value={breakDuration}
                  onChange={(e) =>
                    setBreakDuration(
                      e.target.value
                    )
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
                />

              </div>

            </div>

            {/* Buttons */}

            <div className="flex gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold hover:bg-cyan-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Shift"
                  : "Create Shift"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl bg-slate-700 px-6 py-3 font-semibold hover:bg-slate-600"
              >
                Cancel
              </button>

            </div>

          </form>

        </div>
      )}

      {/* Shift List */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-5 text-xl font-bold">
          Company Shifts
        </h2>

        {loading ? (
          <div className="py-10 text-center text-slate-400">
            Loading shifts...
          </div>
        ) : shifts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">

            <p className="text-slate-400">
              No shifts created yet.
            </p>

            <button
              onClick={() =>
                setShowForm(true)
              }
              className="mt-4 text-cyan-400 hover:text-cyan-300"
            >
              Create your first shift
            </button>

          </div>
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full">

              <thead>

                <tr className="border-b border-slate-700 text-left">

                  <th className="p-3">
                    Shift
                  </th>

                  <th className="p-3">
                    Start
                  </th>

                  <th className="p-3">
                    End
                  </th>

                  <th className="p-3">
                    Grace
                  </th>

                  <th className="p-3">
                    Break
                  </th>

                  <th className="p-3">
                    Status
                  </th>

                  <th className="p-3 text-center">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {shifts.map((shift) => (

                  <tr
                    key={shift.id}
                    className="border-b border-slate-800"
                  >

                    <td className="p-3 font-semibold">
                      {shift.name}
                    </td>

                    <td className="p-3">
                      {shift.startTime}
                    </td>

                    <td className="p-3">
                      {shift.endTime}
                    </td>

                    <td className="p-3">
                      {shift.gracePeriod} min
                    </td>

                    <td className="p-3">
                      {shift.breakDuration} min
                    </td>

                    <td className="p-3">

                      <button
                        onClick={() =>
                          handleToggleStatus(
                            shift
                          )
                        }
                        className={`rounded-full px-3 py-1 text-xs ${
                          shift.status ===
                          "Active"
                            ? "bg-green-600"
                            : "bg-red-600"
                        }`}
                      >
                        {shift.status}
                      </button>

                    </td>

                    <td className="p-3">

                      <div className="flex justify-center gap-3">

                        <button
                          onClick={() =>
                            handleEdit(
                              shift
                            )
                          }
                          className="text-yellow-400 hover:text-yellow-300"
                          title="Edit"
                        >
                          <Pencil size={18} />
                        </button>

                        <button
                          onClick={() =>
                            handleDelete(
                              shift.id
                            )
                          }
                          className="text-red-500 hover:text-red-400"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>
        )}

      </div>

    </div>
  );
}