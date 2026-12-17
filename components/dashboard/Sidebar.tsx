"use client";

import Link from "next/link";
import {
  FaHome,
  FaUsers,
  FaCalendarCheck,
  FaChartBar,
  FaCog,
} from "react-icons/fa";

export default function Sidebar() {
  return (
    <aside className="w-72 bg-slate-950 border-r border-slate-800 min-h-screen p-6">

      <h1 className="text-cyan-400 text-2xl font-bold">
        AMR SMART OFFICE
      </h1>

      <nav className="mt-10 space-y-5">

        <Link
          href="/dashboard"
          className="flex gap-3 items-center text-slate-300 hover:text-cyan-400 transition"
        >
          <FaHome />
          Dashboard
        </Link>

        <Link
          href="/employees"
          className="flex gap-3 items-center text-slate-300 hover:text-cyan-400 transition"
        >
          <FaUsers />
          Employees
        </Link>

        <Link
          href="/attendance"
          className="flex gap-3 items-center text-slate-300 hover:text-cyan-400 transition"
        >
          <FaCalendarCheck />
          Attendance
        </Link>

        <Link
          href="/reports"
          className="flex gap-3 items-center text-slate-300 hover:text-cyan-400 transition"
        >
          <FaChartBar />
          Reports
          <span className="ml-auto text-[10px] bg-cyan-500/20 text-cyan-400 px-2 py-1 rounded-full">
            SOON
          </span>
        </Link>

        <Link
          href="/settings"
          className="flex gap-3 items-center text-slate-300 hover:text-cyan-400 transition"
        >
          <FaCog />
          Settings
        </Link>

      </nav>

    </aside>
  );
}