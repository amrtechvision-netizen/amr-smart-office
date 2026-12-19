"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useEffect, useState } from "react";

import {
  getCompanies,
  deleteCompany,
} from "@/services/companyService";

import { Company } from "@/types/company";

import {
  Eye,
  Pencil,
  Trash2,
  Search,
} from "lucide-react";

export default function CompanyTable() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const router = useRouter();

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    try {
      const data = await getCompanies();
      setCompanies(data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load companies");
    }
  }

  async function handleDelete(id: string) {
    const ok = window.confirm("Delete this company?");

    if (!ok) return;

    try {
      await deleteCompany(id);

      toast.success("Company deleted successfully");

      loadCompanies();
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete company");
    }
  }

  const filtered = companies.filter((company) =>
    company.companyName
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="w-full min-w-0 rounded-2xl bg-slate-900 p-3 sm:p-4 md:p-6">

      {/* Header */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <h2 className="text-xl sm:text-2xl font-bold">
          Companies
        </h2>

        {/* Search */}
        <div className="relative w-full sm:w-64 md:w-72">
          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search Company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-cyan-500"
          />
        </div>

      </div>

      {/* Mobile Scrollable Table */}
      <div className="w-full overflow-x-auto rounded-xl">

        <table className="w-full min-w-[750px] text-sm">

          <thead>
            <tr className="border-b border-slate-700 text-slate-300">

              <th className="p-3 text-left">
                Company
              </th>

              <th className="p-3 text-left">
                Owner
              </th>

              <th className="p-3 text-center">
                Employees
              </th>

              <th className="p-3 text-center">
                Plan
              </th>

              <th className="p-3 text-center">
                Status
              </th>

              <th className="p-3 text-center">
                Action
              </th>

            </tr>
          </thead>

          <tbody>

            {filtered.map((company) => (

              <tr
                key={company.id}
                className="border-b border-slate-800 transition hover:bg-slate-800/40"
              >

                {/* Company */}
                <td className="p-3">

                  <Link
                    href={`/superadmin/companies/${company.companyId}`}
                    className="text-base font-semibold text-cyan-400 transition hover:text-cyan-300 hover:underline"
                  >
                    {company.companyName}
                  </Link>

                  <p className="mt-1 text-xs text-slate-400">
                    {company.email}
                  </p>

                </td>

                {/* Owner */}
                <td className="p-3 whitespace-nowrap">
                  {company.ownerName}
                </td>

                {/* Employees */}
                <td className="p-3 text-center">
                  {company.employeeCount}
                </td>

                {/* Plan */}
                <td className="p-3 text-center">
                  {company.plan}
                </td>

                {/* Status */}
                <td className="p-3 text-center">

                  <span
                    className={`inline-block rounded-full px-3 py-1 text-xs ${
                      company.status === "Active"
                        ? "bg-green-600"
                        : "bg-red-600"
                    }`}
                  >
                    {company.status}
                  </span>

                </td>

                {/* Actions */}
                <td className="p-3">

                  <div className="flex items-center justify-center gap-2">

                    <button
                      type="button"
                      aria-label="View company"
                      onClick={() =>
                        router.push(
                          `/superadmin/companies/${company.companyId}`
                        )
                      }
                      className="rounded-lg p-2 transition hover:bg-slate-700"
                    >
                      <Eye
                        className="text-cyan-400 hover:text-cyan-300"
                        size={19}
                      />
                    </button>

                    <button
                      type="button"
                      aria-label="Edit company"
                      onClick={() =>
                        router.push(
                          `/superadmin/companies/edit/${company.companyId}`
                        )
                      }
                      className="rounded-lg p-2 transition hover:bg-slate-700"
                    >
                      <Pencil
                        size={19}
                        className="text-yellow-400 hover:text-yellow-300"
                      />
                    </button>

                    <button
                      type="button"
                      aria-label="Delete company"
                      onClick={() =>
                        handleDelete(company.id!)
                      }
                      className="rounded-lg p-2 transition hover:bg-slate-700"
                    >
                      <Trash2
                        size={19}
                        className="text-red-500 hover:text-red-400"
                      />
                    </button>

                  </div>

                </td>

              </tr>

            ))}

            {/* Empty State */}
            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="p-8 text-center text-slate-400"
                >
                  No companies found.
                </td>
              </tr>
            )}

          </tbody>

        </table>

      </div>

      {/* Mobile Scroll Hint */}
      <p className="mt-3 text-xs text-slate-500 sm:hidden">
        Swipe left or right to view all company details.
      </p>

    </div>
  );
}