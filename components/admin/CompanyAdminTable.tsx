"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  getCompanyAdmins,
  deleteCompanyAdmin,
} from "@/services/adminService";

import {
  Search,
  Pencil,
  Trash2,
  Plus,
} from "lucide-react";

export default function CompanyAdminTable() {
  const params = useParams();
  const router = useRouter();

  /*
   * URL:
   * /superadmin/companies/ZSN0001/admins
   *
   * ZSN0001 = Manual Company ID
   */
  const companyId = params.companyId as string;

  const [admins, setAdmins] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!companyId) return;

    loadAdmins();
  }, [companyId]);

  async function loadAdmins() {
    try {
      setLoading(true);

      const normalizedCompanyId =
        companyId.trim().toUpperCase();

      const data =
        await getCompanyAdmins(
          normalizedCompanyId
        );

      /*
       * Safety filter:
       * only role = admin
       */
      const onlyAdmins = data.filter(
        (admin: any) =>
          admin.role === "admin"
      );

      setAdmins(onlyAdmins);
    } catch (error) {
      console.error(
        "Failed to load admins:",
        error
      );

      toast.error(
        "Failed to load Company Admins"
      );

      setAdmins([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(
    id: string
  ) {
    const ok = window.confirm(
      "Delete this Company Admin?"
    );

    if (!ok) return;

    try {
      await deleteCompanyAdmin(id);

      toast.success(
        "Company Admin Deleted"
      );

      await loadAdmins();
    } catch (error) {
      console.error(error);

      toast.error(
        "Delete Failed"
      );
    }
  }

  const filtered = admins.filter(
    (admin) => {
      const searchText =
        search.toLowerCase();

      const name =
        admin.name ||
        admin.fullName ||
        `${admin.firstName || ""} ${
          admin.lastName || ""
        }`;

      return (
        name
          .toLowerCase()
          .includes(searchText) ||
        (admin.email || "")
          .toLowerCase()
          .includes(searchText) ||
        (admin.employeeId || "")
          .toLowerCase()
          .includes(searchText)
      );
    }
  );

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* TOP HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <h2 className="text-2xl font-bold text-white">
            Company Admins
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Manage administrators for company{" "}
            <span className="font-semibold text-cyan-400">
              {companyId}
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

          {/* Search */}

          <div className="relative">

            <Search
              size={18}
              className="absolute left-3 top-3 text-slate-400"
            />

            <input
              type="text"
              placeholder="Search admin..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-10 pr-4 text-white outline-none focus:border-cyan-500 sm:w-64"
            />

          </div>

          {/* Create Admin */}

          <button
            type="button"
            onClick={() =>
              router.push(
                `/superadmin/companies/${companyId}/admins/create`
              )
            }
            className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
          >
            <Plus size={18} />

            Create Admin
          </button>

        </div>

      </div>

      {/* ================================================= */}
      {/* ADMIN COUNT */}
      {/* ================================================= */}

      <div className="grid gap-4 md:grid-cols-3">

        {/* Total Admins */}

        <div className="rounded-2xl bg-indigo-600 p-6 shadow-lg">

          <p className="text-sm font-medium text-indigo-100">
            Total Company Admins
          </p>

          <h2 className="mt-2 text-4xl font-bold text-white">
            {admins.length}
          </h2>

        </div>

        {/* Showing */}

        <div className="rounded-2xl bg-slate-900 p-6">

          <p className="text-sm font-medium text-slate-400">
            Showing
          </p>

          <h2 className="mt-2 text-4xl font-bold text-white">
            {filtered.length}
          </h2>

        </div>

        {/* Company */}

        <div className="rounded-2xl bg-slate-900 p-6">

          <p className="text-sm font-medium text-slate-400">
            Company ID
          </p>

          <h2 className="mt-2 text-2xl font-bold text-cyan-400">
            {companyId}
          </h2>

        </div>

      </div>

      {/* ================================================= */}
      {/* TABLE */}
      {/* ================================================= */}

      <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">

        <table className="w-full">

          <thead>

            <tr className="border-b border-slate-700">

              <th className="p-4 text-left text-sm text-slate-300">
                Employee ID
              </th>

              <th className="p-4 text-left text-sm text-slate-300">
                Name
              </th>

              <th className="p-4 text-left text-sm text-slate-300">
                Email
              </th>

              <th className="p-4 text-left text-sm text-slate-300">
                Phone
              </th>

              <th className="p-4 text-left text-sm text-slate-300">
                Company ID
              </th>

              <th className="p-4 text-left text-sm text-slate-300">
                Status
              </th>

              <th className="p-4 text-center text-sm text-slate-300">
                Action
              </th>

            </tr>

          </thead>

          <tbody>

            {loading ? (

              <tr>
                <td
                  colSpan={7}
                  className="p-8 text-center text-slate-400"
                >
                  Loading admins...
                </td>
              </tr>

            ) : filtered.length === 0 ? (

              <tr>
                <td
                  colSpan={7}
                  className="p-8 text-center text-slate-400"
                >
                  No Company Admin found.
                </td>
              </tr>

            ) : (

              filtered.map(
                (admin) => {

                  const adminName =
                    admin.name ||
                    admin.fullName ||
                    `${admin.firstName || ""} ${
                      admin.lastName || ""
                    }`.trim() ||
                    "-";

                  return (
                    <tr
                      key={admin.id}
                      className="border-b border-slate-800 hover:bg-slate-800/50"
                    >

                      {/* Employee ID */}

                      <td className="p-4 font-semibold text-cyan-400">
                        {admin.employeeId ||
                          "-"}
                      </td>

                      {/* Name */}

                      <td className="p-4 font-medium text-white">
                        {adminName}
                      </td>

                      {/* Email */}

                      <td className="p-4 text-slate-300">
                        {admin.email ||
                          "-"}
                      </td>

                      {/* Phone */}

                      <td className="p-4 text-slate-300">
                        {admin.phone ||
                          "-"}
                      </td>

                      {/* Company ID */}

                      <td className="p-4 font-semibold text-cyan-400">
                        {admin.companyId ||
                          companyId}
                      </td>

                      {/* Status */}

                      <td className="p-4">

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            admin.status ===
                            "Inactive"
                              ? "bg-red-600 text-white"
                              : "bg-green-600 text-white"
                          }`}
                        >
                          {admin.status ||
                            "Active"}
                        </span>

                      </td>

                      {/* Actions */}

                      <td className="p-4">

                        <div className="flex justify-center gap-3">

                          {/* Edit */}

                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/superadmin/companies/${companyId}/admins/edit/${admin.id}`
                              )
                            }
                            className="rounded-lg p-2 hover:bg-slate-800"
                            title="Edit Admin"
                          >
                            <Pencil
                              size={18}
                              className="text-yellow-400"
                            />
                          </button>

                          {/* Delete */}

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(
                                admin.id
                              )
                            }
                            className="rounded-lg p-2 hover:bg-slate-800"
                            title="Delete Admin"
                          >
                            <Trash2
                              size={18}
                              className="text-red-500"
                            />
                          </button>

                        </div>

                      </td>

                    </tr>
                  );
                }
              )

            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}