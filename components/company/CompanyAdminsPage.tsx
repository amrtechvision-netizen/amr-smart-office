"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Eye,
  Pencil,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  collection,
  getDocs,
  query,
  where,
  deleteDoc,
  doc,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

type CompanyAdmin = {
  id: string;
  employeeId?: string;
  companyId?: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
  status?: string;
  createdAt?: any;
};

export default function CompanyAdminsPage() {
  const [admins, setAdmins] = useState<CompanyAdmin[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAdmins();
  }, []);

  async function loadAdmins() {
    try {
      setLoading(true);

      const q = query(
        collection(db, "employees"),
        where("role", "==", "admin")
      );

      const snapshot = await getDocs(q);

      const data = snapshot.docs.map((adminDoc) => ({
        id: adminDoc.id,
        ...adminDoc.data(),
      })) as CompanyAdmin[];

      setAdmins(data);
    } catch (error) {
      console.error(
        "Failed to load Company Admins:",
        error
      );

      toast.error(
        "Failed to load Company Admins"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(
    admin: CompanyAdmin
  ) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${
        admin.name || "this Company Admin"
      }?`
    );

    if (!confirmed) return;

    try {
      await deleteDoc(
        doc(db, "employees", admin.id)
      );

      toast.success(
        "Company Admin deleted"
      );

      await loadAdmins();
    } catch (error) {
      console.error(
        "Failed to delete admin:",
        error
      );

      toast.error(
        "Failed to delete Company Admin"
      );
    }
  }

  const filteredAdmins =
    admins.filter((admin) => {
      const text =
        search.toLowerCase();

      return (
        admin.name
          ?.toLowerCase()
          .includes(text) ||
        admin.email
          ?.toLowerCase()
          .includes(text) ||
        admin.phone
          ?.toLowerCase()
          .includes(text) ||
        admin.employeeId
          ?.toLowerCase()
          .includes(text) ||
        admin.companyId
          ?.toLowerCase()
          .includes(text)
      );
    });

  const activeAdmins =
    admins.filter(
      (admin) =>
        admin.status === "Active"
    ).length;

  const companiesWithAdmins =
    new Set(
      admins
        .map(
          (admin) =>
            admin.companyId
        )
        .filter(Boolean)
    ).size;

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div>
        <div className="flex items-center gap-3">

          <div className="rounded-xl bg-indigo-600 p-3">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h1 className="text-3xl font-bold text-white">
              Company Admins
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Manage all company administrators
            </p>
          </div>

        </div>
      </div>

      {/* STATS */}

      <div className="grid gap-5 md:grid-cols-3">

        {/* TOTAL */}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <p className="text-sm text-slate-400">
            Total Company Admins
          </p>

          <h2 className="mt-2 text-4xl font-bold text-indigo-400">
            {admins.length}
          </h2>

        </div>

        {/* ACTIVE */}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <p className="text-sm text-slate-400">
            Active Admins
          </p>

          <h2 className="mt-2 text-4xl font-bold text-green-400">
            {activeAdmins}
          </h2>

        </div>

        {/* COMPANIES */}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <p className="text-sm text-slate-400">
            Companies With Admins
          </p>

          <h2 className="mt-2 text-4xl font-bold text-cyan-400">
            {companiesWithAdmins}
          </h2>

        </div>

      </div>

      {/* SEARCH */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-500"
          />

          <input
            type="text"
            placeholder="Search by name, admin code, email or company ID..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-indigo-500"
          />

        </div>

      </div>

      {/* TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        {loading ? (

          <div className="p-10 text-center text-slate-400">
            Loading Company Admins...
          </div>

        ) : filteredAdmins.length === 0 ? (

          <div className="p-10 text-center">

            <ShieldCheck
              size={42}
              className="mx-auto mb-4 text-slate-600"
            />

            <p className="text-lg font-semibold text-white">
              No Company Admins Found
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="px-5 py-4">
                    Admin Code
                  </th>

                  <th className="px-5 py-4">
                    Name
                  </th>

                  <th className="px-5 py-4">
                    Email
                  </th>

                  <th className="px-5 py-4">
                    Phone
                  </th>

                  <th className="px-5 py-4">
                    Company ID
                  </th>

                  <th className="px-5 py-4">
                    Status
                  </th>

                  <th className="px-5 py-4 text-center">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {filteredAdmins.map(
                  (admin) => (

                    <tr
                      key={admin.id}
                      className="border-b border-slate-800 hover:bg-slate-800/60"
                    >

                      {/* ADMIN CODE */}

                      <td className="px-5 py-4">

                        <span className="font-mono font-semibold text-indigo-400">
                          {admin.employeeId || "-"}
                        </span>

                      </td>

                      {/* NAME */}

                      <td className="px-5 py-4 font-semibold text-white">
                        {admin.name || "-"}
                      </td>

                      {/* EMAIL */}

                      <td className="px-5 py-4 text-slate-300">
                        {admin.email || "-"}
                      </td>

                      {/* PHONE */}

                      <td className="px-5 py-4 text-slate-300">
                        {admin.phone || "-"}
                      </td>

                      {/* COMPANY ID */}

                      <td className="px-5 py-4">

                        <span className="font-mono font-semibold text-cyan-400">
                          {admin.companyId || "-"}
                        </span>

                      </td>

                      {/* STATUS */}

                      <td className="px-5 py-4">

                        <span
                          className={
                            admin.status ===
                            "Active"
                              ? "rounded-full bg-green-500/20 px-3 py-1 text-xs font-medium text-green-400"
                              : "rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400"
                          }
                        >
                          {admin.status ||
                            "Inactive"}
                        </span>

                      </td>

                      {/* ACTIONS */}

                      <td className="px-5 py-4">

                        <div className="flex justify-center gap-2">

                          <Link
  href={`/superadmin/companies/${admin.companyId}`}
  title="View Company"
  className="rounded-lg bg-cyan-600 p-2 transition hover:bg-cyan-700"
>
  <Eye size={17} />
</Link>

                          <Link
                            href={`/superadmin/companies/${admin.companyId}/admins/edit/${admin.id}`}
                            title="Edit Admin"
                            className="rounded-lg bg-yellow-600 p-2 transition hover:bg-yellow-700"
                          >
                            <Pencil size={17} />
                          </Link>

                          <button
                            type="button"
                            title="Delete Admin"
                            onClick={() =>
                              handleDelete(
                                admin
                              )
                            }
                            className="rounded-lg bg-red-600 p-2 transition hover:bg-red-700"
                          >
                            <Trash2 size={17} />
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