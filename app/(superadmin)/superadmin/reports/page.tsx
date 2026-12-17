"use client";

import {
  BarChart3,
  Clock,
  Construction,
} from "lucide-react";

export default function SuperAdminReportsPage() {
  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">

      <div className="mx-auto flex min-h-[75vh] max-w-4xl flex-col items-center justify-center text-center">

        <div className="mb-6 rounded-2xl bg-cyan-500/10 p-6">
          <BarChart3 size={60} className="text-cyan-400" />
        </div>

        <h1 className="text-3xl font-bold md:text-4xl">
          Reports & Analytics
        </h1>

        <p className="mt-4 max-w-xl text-slate-400">
          View company performance, employee attendance,
          payroll and other business reports from one place.
        </p>

        <div className="mt-8 flex items-center gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-6 py-4">

          <Construction className="text-cyan-400" />

          <span className="font-semibold text-cyan-400">
            Coming Soon
          </span>

          <Clock size={18} className="text-cyan-400" />

        </div>

        <p className="mt-5 text-sm text-slate-500">
          Super Admin – All Companies Reports
        </p>

      </div>

    </div>
  );
}