"use client";

import {
  BarChart3,
  Building2,
  Construction,
  FileBarChart,
  Clock,
  ShieldCheck,
} from "lucide-react";

export default function AdminReportsPage() {
  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white md:p-8">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold md:text-3xl">
            Reports & Analytics
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            View and analyze your company's business performance.
          </p>
        </div>

        {/* Company Information */}
        <div className="mb-8 rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-slate-900 to-cyan-950/30 p-6">
          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-cyan-500/10 p-3">
              <Building2 size={30} className="text-cyan-400" />
            </div>

            <div>
              <h2 className="text-xl font-semibold">
                Company Reports
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Reports are intended for your assigned company only.
              </p>
            </div>
          </div>
        </div>

        {/* Coming Soon */}
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-8 text-center md:p-14">

          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-cyan-500/10">
            <BarChart3 size={42} className="text-cyan-400" />
          </div>

          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-sm text-amber-300">
            <Construction size={16} />
            Coming Soon
          </div>

          <h2 className="text-3xl font-bold">
            Company Reports Module
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-400">
            Access your company's employee, attendance, payroll
            and other management reports from one place.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">

            <div className="rounded-xl border border-white/10 bg-white/5 p-5">
              <FileBarChart className="mx-auto mb-3 text-blue-400" size={28} />
              <h3 className="font-medium">Employee Reports</h3>
              <p className="mt-1 text-xs text-slate-500">
                Employee information
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-5">
              <Clock className="mx-auto mb-3 text-green-400" size={28} />
              <h3 className="font-medium">Attendance Reports</h3>
              <p className="mt-1 text-xs text-slate-500">
                Attendance analysis
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-5">
              <BarChart3 className="mx-auto mb-3 text-purple-400" size={28} />
              <h3 className="font-medium">Payroll Reports</h3>
              <p className="mt-1 text-xs text-slate-500">
                Salary analysis
              </p>
            </div>

          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-cyan-400">
            <ShieldCheck size={18} />
            Company Admin Access
          </div>

        </div>
      </div>
    </div>
  );
}