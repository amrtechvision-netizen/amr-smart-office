"use client";

import {
  FaChartBar,
  FaCalendarCheck,
  FaUsers,
  FaMoneyBillWave,
  FaFileDownload,
  FaClock,
} from "react-icons/fa";

const reportModules = [
  {
    title: "Attendance Reports",
    description: "Daily, weekly and monthly attendance reports.",
    icon: FaCalendarCheck,
  },
  {
    title: "Employee Reports",
    description: "Employee details and workforce reports.",
    icon: FaUsers,
  },
  {
    title: "Payroll Reports",
    description: "Salary, deductions and payroll summaries.",
    icon: FaMoneyBillWave,
  },
  {
    title: "Export Reports",
    description: "Download reports in Excel and PDF format.",
    icon: FaFileDownload,
  },
];

export default function ReportsPage() {
  return (
    <div className="min-h-screen bg-slate-950 p-6 md:p-10 text-white">

      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-4 mb-10">

          <div className="bg-cyan-500/10 p-4 rounded-2xl">
            <FaChartBar className="text-cyan-400 text-3xl" />
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              Reports & Analytics
            </h1>

            <p className="text-slate-400 mt-1">
              Manage and analyze your company reports.
            </p>
          </div>

        </div>

        {/* Coming Soon */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 rounded-3xl p-10 md:p-16 text-center">

          <div className="w-20 h-20 mx-auto rounded-2xl bg-cyan-500/10 flex items-center justify-center mb-6">
            <FaClock className="text-cyan-400 text-4xl" />
          </div>

          <span className="inline-block bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 px-4 py-2 rounded-full text-sm font-semibold mb-5">
            COMING SOON
          </span>

          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Reports Module
          </h2>

          <p className="text-slate-400 max-w-xl mx-auto leading-7">
            We are working on a powerful reporting system
            to help you analyze attendance, employees,
            payroll and overall company performance.
          </p>

          <div className="mt-8 text-cyan-400 font-medium">
            Something Powerful Is Coming!
          </div>

        </div>

        {/* Report Modules */}
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-10">

          {reportModules.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.title}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 opacity-80"
              >

                <Icon className="text-cyan-400 text-2xl mb-5" />

                <h3 className="font-semibold text-lg mb-2">
                  {item.title}
                </h3>

                <p className="text-slate-400 text-sm leading-6">
                  {item.description}
                </p>

                <div className="mt-5 text-xs text-cyan-400 font-semibold">
                  COMING SOON
                </div>

              </div>
            );
          })}

        </div>

      </div>

    </div>
  );
}