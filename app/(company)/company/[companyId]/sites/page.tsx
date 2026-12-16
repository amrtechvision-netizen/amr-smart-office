"use client";

import { useParams } from "next/navigation";

export default function CompanySitesPage() {
  const params = useParams();

  const companyId = params.companyId as string;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Work Sites
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Manage company work sites
        </p>
      </div>

      <div className="rounded-2xl bg-slate-900 p-6">
        <p className="text-slate-400">
          Company ID:{" "}
          <span className="text-white">
            {companyId}
          </span>
        </p>
      </div>
    </div>
  );
}