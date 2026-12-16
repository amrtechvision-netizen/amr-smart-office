"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import toast from "react-hot-toast";

import {
  getCompanies,
  deleteCompany,
} from "@/services/companyService";
import { useEffect, useState } from "react";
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
    const data = await getCompanies();
    setCompanies(data);
  }
  async function handleDelete(id: string) {

  const ok = window.confirm(
    "Delete this company?"
  );

  if (!ok) return;

  try {

    await deleteCompany(id);

    toast.success(
      "Company deleted successfully"
    );

    loadCompanies();

  } catch (error) {

    console.error(error);

    toast.error(
      "Failed to delete company"
    );

  }

}

  const filtered = companies.filter((company) =>
    company.companyName
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="rounded-2xl bg-slate-900 p-6">

      <div className="mb-6 flex items-center justify-between">

        <h2 className="text-2xl font-bold">
          Companies
        </h2>

        <div className="relative">

          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            placeholder="Search Company..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="rounded-xl border border-slate-700 bg-slate-950 py-2 pl-10 pr-4 outline-none"
          />

        </div>

      </div>

      <div className="overflow-x-auto">

        <table className="w-full">

          <thead>

            <tr className="border-b border-slate-700">

              <th className="p-3 text-left">
                Company
              </th>

              <th className="p-3 text-left">
                Owner
              </th>

              <th className="p-3">
                Employees
              </th>

              <th className="p-3">
                Plan
              </th>

              <th className="p-3">
                Status
              </th>

              <th className="p-3">
                Action
              </th>

            </tr>

          </thead>

          <tbody>

            {filtered.map((company) => (

              <tr
                key={company.id}
                className="border-b border-slate-800"
              >

                <td className="p-3">

  <Link
    href={`/superadmin/companies/${company.companyId}`}
    className="text-lg font-semibold text-cyan-400 hover:text-cyan-300 hover:underline transition"
  >
    {company.companyName}
  </Link>

  <p className="mt-1 text-xs text-slate-400">
    {company.email}
  </p>

</td>

                <td className="p-3">

                  {company.ownerName}

                </td>

                <td className="text-center">

                  {company.employeeCount}

                </td>

                <td className="text-center">

                  {company.plan}

                </td>

                <td className="text-center">

                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
                      company.status === "Active"
                        ? "bg-green-600"
                        : "bg-red-600"
                    }`}
                  >
                    {company.status}
                  </span>

                </td>

                <td>

                  <div className="flex justify-center gap-3">

  <button
  onClick={() =>
    router.push(
  `/superadmin/companies/${company.companyId}`
)
  }
>
  <Eye
    className="text-cyan-400 hover:text-cyan-300"
    size={18}
  />
</button>

  <button
    onClick={() =>
      router.push(
        `/superadmin/companies/edit/${company.companyId}`
      )
    }
  >
    <Pencil
      size={18}
      className="text-yellow-400 hover:text-yellow-300"
    />
  </button>

  <button
    onClick={() =>
      handleDelete(company.id!)
    }
  >
    <Trash2
      size={18}
      className="text-red-500 hover:text-red-400"
    />
  </button>

</div>

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </div>
  );
}