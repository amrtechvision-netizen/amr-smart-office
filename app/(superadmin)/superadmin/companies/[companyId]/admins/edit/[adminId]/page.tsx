"use client";

import { useEffect, useState } from "react";
import {
  doc,
  getDoc,
  updateDoc,
} from "firebase/firestore";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Save, ShieldCheck } from "lucide-react";

import { db } from "@/lib/firebase";

interface AdminForm {
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  status: string;
}

export default function EditCompanyAdminPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(
    params.companyId || ""
  )
    .trim()
    .toUpperCase();

  const adminId = String(
    params.adminId || ""
  ).trim();

  const [form, setForm] = useState<AdminForm>({
    employeeId: "",
    name: "",
    email: "",
    phone: "",
    status: "Active",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!companyId || !adminId) return;

    loadAdmin();
  }, [companyId, adminId]);

  async function loadAdmin() {
    try {
      setLoading(true);

      const adminRef = doc(
        db,
        "employees",
        adminId
      );

      const adminSnapshot =
        await getDoc(adminRef);

      if (!adminSnapshot.exists()) {
        toast.error("Company Admin not found");
        router.push(
          `/superadmin/companies/${companyId}/admins`
        );
        return;
      }

      const data = adminSnapshot.data();

      /*
       * Safety check:
       * URL companyId aur admin ke companyId
       * same hone chahiye.
       */
      const adminCompanyId =
        typeof data.companyId === "string"
          ? data.companyId.trim().toUpperCase()
          : "";

      if (
        adminCompanyId &&
        adminCompanyId !== companyId
      ) {
        toast.error(
          "This admin does not belong to this company."
        );

        router.push(
          `/superadmin/companies/${companyId}/admins`
        );

        return;
      }

      /*
       * Safety check:
       * Sirf Company Admin edit ho.
       */
      if (data.role !== "admin") {
        toast.error(
          "This employee is not a Company Admin."
        );

        router.push(
          `/superadmin/companies/${companyId}/admins`
        );

        return;
      }

      const fullName =
        data.name ||
        data.fullName ||
        `${data.firstName || ""} ${
          data.lastName || ""
        }`.trim();

      setForm({
        employeeId:
          data.employeeId || "",

        name: fullName,

        email:
          data.email || "",

        phone:
          data.phone || "",

        status:
          data.status || "Active",
      });
    } catch (error) {
      console.error(
        "Failed to load Company Admin:",
        error
      );

      toast.error(
        "Failed to load Company Admin"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    field: keyof AdminForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!form.name.trim()) {
      toast.error("Admin name is required");
      return;
    }

    if (!form.email.trim()) {
      toast.error("Email is required");
      return;
    }

    if (!form.phone.trim()) {
      toast.error("Phone number is required");
      return;
    }

    try {
      setSaving(true);

      const adminRef = doc(
        db,
        "employees",
        adminId
      );

      /*
       * IMPORTANT:
       *
       * companyId aur role ko update nahi kar rahe.
       *
       * Company Admin ki company fixed rahegi.
       */
      await updateDoc(adminRef, {
        name: form.name.trim(),
        fullName: form.name.trim(),

        email: form.email.trim(),

        phone: form.phone.trim(),

        status: form.status,

        updatedAt: new Date(),
      });

      toast.success(
        "Company Admin updated successfully"
      );

      router.push(
        `/superadmin/companies/${companyId}/admins`
      );
    } catch (error) {
      console.error(
        "Failed to update Company Admin:",
        error
      );

      toast.error(
        "Failed to update Company Admin"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-400">
          Loading Company Admin...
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

        <div className="flex items-center gap-4">

          <div className="rounded-xl bg-indigo-600 p-3">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-white">
              Edit Company Admin
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Update Company Admin details
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={() =>
            router.push(
              `/superadmin/companies/${companyId}/admins`
            )
          }
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 font-semibold text-white transition hover:bg-slate-800"
        >
          <ArrowLeft size={18} />

          Back to Admins
        </button>

      </div>

      {/* ================================================= */}
      {/* COMPANY INFO */}
      {/* ================================================= */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <p className="text-sm text-slate-400">
          Company
        </p>

        <p className="mt-1 font-mono text-lg font-semibold text-cyan-400">
          {companyId}
        </p>

      </div>

      {/* ================================================= */}
      {/* FORM */}
      {/* ================================================= */}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-slate-900 p-6"
      >

        <div className="grid gap-6 md:grid-cols-2">

          {/* ADMIN CODE */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Admin Code
            </label>

            <input
              type="text"
              value={form.employeeId}
              disabled
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-slate-500 outline-none"
            />

            <p className="mt-1 text-xs text-slate-500">
              Admin code cannot be changed.
            </p>
          </div>

          {/* COMPANY */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Company ID
            </label>

            <input
              type="text"
              value={companyId}
              disabled
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-cyan-400 outline-none"
            />

            <p className="mt-1 text-xs text-slate-500">
              Company assignment cannot be changed here.
            </p>
          </div>

          {/* NAME */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Admin Name
            </label>

            <input
              type="text"
              value={form.name}
              onChange={(e) =>
                handleChange(
                  "name",
                  e.target.value
                )
              }
              placeholder="Enter admin name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
            />
          </div>

          {/* EMAIL */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Email
            </label>

            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                handleChange(
                  "email",
                  e.target.value
                )
              }
              placeholder="admin@company.com"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
            />
          </div>

          {/* PHONE */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Phone
            </label>

            <input
              type="tel"
              value={form.phone}
              onChange={(e) =>
                handleChange(
                  "phone",
                  e.target.value
                )
              }
              placeholder="Enter phone number"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-cyan-500"
            />
          </div>

          {/* STATUS */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Status
            </label>

            <select
              value={form.status}
              onChange={(e) =>
                handleChange(
                  "status",
                  e.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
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

        {/* ================================================= */}
        {/* ACTIONS */}
        {/* ================================================= */}

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:justify-end">

          <button
            type="button"
            onClick={() =>
              router.push(
                `/superadmin/companies/${companyId}/admins`
              )
            }
            className="rounded-xl border border-slate-700 px-6 py-3 font-semibold text-slate-300 transition hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={18} />

            {saving
              ? "Saving..."
              : "Save Changes"}
          </button>

        </div>

      </form>

    </div>
  );
}