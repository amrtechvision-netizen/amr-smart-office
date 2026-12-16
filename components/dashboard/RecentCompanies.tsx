"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { getRecentCompanies } from "@/services/companyService";
import { Company } from "@/types/company";

export default function RecentCompanies() {
  const router = useRouter();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCompanies();
  }, []);

  async function loadCompanies() {
    try {
      setLoading(true);

      const data = await getRecentCompanies();

      setCompanies(data);
    } catch (error) {
      console.error(
        "Failed to load recent companies:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  /**
   * IMPORTANT:
   *
   * URL me Firestore document ID nahi jayega.
   *
   * Example:
   * company.id        = 5wcQ0gD9zYtVA7kN1RKN
   * company.companyId = ZSN0001
   *
   * URL:
   * /superadmin/companies/ZSN0001
   */
  function openCompany(companyId: string) {
    if (!companyId) {
      console.error("Company ID is missing");
      return;
    }

    router.push(
      `/superadmin/companies/${companyId}`
    );
  }

  return (
    <div>
      <h2 className="mb-4 text-xl font-semibold text-white">
        Recent Companies
      </h2>

      <div className="space-y-4">
        {/* Loading */}
        {loading && (
          <p className="text-slate-400">
            Loading companies...
          </p>
        )}

        {/* Companies */}
        {!loading &&
          companies.map((company) => (
            <button
              key={company.id}
              type="button"
              onClick={() => {
                if (!company.companyId) {
                  console.error(
                    "Company ID missing:",
                    company
                  );
                  return;
                }

                openCompany(
                  company.companyId
                );
              }}
              className="flex w-full items-center justify-between rounded-xl border-b border-slate-800 p-3 text-left transition hover:bg-slate-800"
            >
              {/* Company Information */}
              <div>
                <h3 className="font-semibold text-white">
                  {company.companyName}
                </h3>

                <p className="text-sm text-slate-400">
                  {company.ownerName}
                </p>

                <p className="mt-1 text-xs text-cyan-400">
                  Company ID:{" "}
                  {company.companyId}
                </p>
              </div>

              {/* Status */}
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-green-600 px-3 py-1 text-xs text-white">
                  {company.status}
                </span>

                <span className="text-slate-400">
                  →
                </span>
              </div>
            </button>
          ))}

        {/* Empty */}
        {!loading &&
          companies.length === 0 && (
            <p className="text-slate-400">
              No companies found.
            </p>
          )}
      </div>
    </div>
  );
}