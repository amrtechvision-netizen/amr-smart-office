"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  ArrowLeft,
  Building2,
  Search,
  UserPlus,
} from "lucide-react";

import { getCompanies } from "@/services/companyService";
import { Company } from "@/types/company";

export default function CompanyAdminCompanySelect() {
  const router = useRouter();

  const [companies, setCompanies] =
    useState<Company[]>([]);

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    try {
      setLoading(true);

      const data =
        await getCompanies();

      setCompanies(data);
    } catch (error) {
      console.error(
        "Failed to load companies:",
        error
      );

      toast.error(
        "Failed to load companies"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSelectCompany(company: Company) {
  if (!company.companyId) {
    toast.error("Company ID not found");
    return;
  }

  const normalizedCompanyId = company.companyId
    .trim()
    .toUpperCase();

  router.push(
    `/superadmin/companies/${normalizedCompanyId}/admins/create`
  );
}

  const filteredCompanies =
    companies.filter((company) => {
      const searchValue =
        search.toLowerCase();

      return (
        company.companyName
          ?.toLowerCase()
          .includes(searchValue) ||
        company.companyId
          ?.toLowerCase()
          .includes(searchValue) ||
        company.ownerName
          ?.toLowerCase()
          .includes(searchValue)
      );
    });

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-6xl">
        {/* Header */}

        <div className="mb-8">
          <button
            type="button"
            onClick={() =>
              router.push(
                "/superadmin"
              )
            }
            className="mb-5 flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >
            <ArrowLeft size={18} />

            Back to Dashboard
          </button>

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-3">
              <UserPlus size={24} />
            </div>

            <div>
              <h1 className="text-3xl font-bold">
                Create Company Admin
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Select a company to create
                its Company Admin
              </p>
            </div>
          </div>
        </div>

        {/* Search */}

        <div className="mb-6">
          <div className="relative max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              placeholder="Search company..."
              className="w-full rounded-xl border border-slate-700 bg-slate-900 py-3 pl-10 pr-4 text-white outline-none transition focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Loading */}

        {loading && (
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
            <p className="text-slate-400">
              Loading companies...
            </p>
          </div>
        )}

        {/* No companies */}

        {!loading &&
          companies.length === 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center">
              <Building2
                size={40}
                className="mx-auto mb-4 text-slate-600"
              />

              <h2 className="text-xl font-semibold">
                No Companies Found
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Create a company first
                before creating a Company
                Admin.
              </p>

              <button
                type="button"
                onClick={() =>
                  router.push(
                    "/superadmin/create-company"
                  )
                }
                className="mt-5 rounded-xl bg-cyan-600 px-5 py-3 font-semibold transition hover:bg-cyan-700"
              >
                Create Company
              </button>
            </div>
          )}

        {/* Company List */}

        {!loading &&
          filteredCompanies.length > 0 && (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredCompanies.map(
                (company) => (
                  <button
                    key={company.id}
                    type="button"
                    onClick={() =>
                      handleSelectCompany(
                        company
                      )
                    }
                    className="group rounded-2xl border border-slate-800 bg-slate-900 p-5 text-left transition hover:border-indigo-500 hover:bg-slate-800"
                  >
                    {/* Company Icon */}

                    <div className="mb-5 flex items-start justify-between">
                      <div className="rounded-xl bg-indigo-600/20 p-3 text-indigo-400">
                        <Building2
                          size={24}
                        />
                      </div>

                      <UserPlus
                        size={20}
                        className="text-slate-600 transition group-hover:text-indigo-400"
                      />
                    </div>

                    {/* Company Name */}

                    <h2 className="text-xl font-bold text-white">
                      {company.companyName}
                    </h2>

                    {/* Company ID */}

                    <div className="mt-3">
                      <p className="text-xs uppercase tracking-wide text-slate-500">
                        Company ID
                      </p>

                      <p className="mt-1 font-mono text-sm font-semibold text-cyan-400">
                        {company.companyId}
                      </p>
                    </div>

                    {/* Owner */}

                    <div className="mt-4">
                      <p className="text-xs uppercase tracking-wide text-slate-500">
                        Owner
                      </p>

                      <p className="mt-1 text-sm text-slate-300">
                        {company.ownerName}
                      </p>
                    </div>

                    {/* Plan / Status */}

                    <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                      <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">
                        {company.plan}
                      </span>

                      <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs text-green-400">
                        {company.status}
                      </span>
                    </div>

                    {/* Select */}

                    <div className="mt-5 rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white transition group-hover:bg-indigo-500">
                      Select Company
                    </div>
                  </button>
                )
              )}
            </div>
          )}

        {/* Search result empty */}

        {!loading &&
          companies.length > 0 &&
          filteredCompanies.length === 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
              <p className="text-slate-400">
                No company matches your
                search.
              </p>
            </div>
          )}
      </div>
    </div>
  );
}