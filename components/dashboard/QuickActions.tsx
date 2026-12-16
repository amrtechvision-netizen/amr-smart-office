"use client";

import { useRouter } from "next/navigation";

import {
  Building2,
  UserPlus,
  Eye,
} from "lucide-react";

export default function QuickActions() {
  const router = useRouter();

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold text-white">
        Quick Actions
      </h2>

      <div className="space-y-4">
        {/* Create Company */}
        <button
          type="button"
          onClick={() =>
            router.push(
              "/superadmin/create-company"
            )
          }
          className="flex w-full items-center gap-3 rounded-xl bg-cyan-600 px-5 py-4 font-semibold text-white transition hover:bg-cyan-700"
        >
          <Building2 size={22} />

          Create Company
        </button>

        {/* Create Company Admin */}
        <button
          type="button"
          onClick={() =>
            router.push(
              "/superadmin/create-company-admin"
            )
          }
          className="flex w-full items-center gap-3 rounded-xl bg-indigo-600 px-5 py-4 font-semibold text-white transition hover:bg-indigo-700"
        >
          <UserPlus size={22} />

          Create Company Admin
        </button>

        {/* View Companies */}
        <button
          type="button"
          onClick={() =>
            router.push(
              "/superadmin/companies"
            )
          }
          className="flex w-full items-center gap-3 rounded-xl bg-slate-800 px-5 py-4 font-semibold text-white transition hover:bg-slate-700"
        >
          <Eye size={22} />

          View Companies
        </button>
      </div>
    </div>
  );
}