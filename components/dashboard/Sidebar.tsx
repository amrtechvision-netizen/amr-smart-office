"use client";

import Link from "next/link";
import {
  FaHome,
  FaUsers,
  FaCalendarCheck,
  FaCog,
} from "react-icons/fa";

export default function Sidebar() {
  return (
    <aside className="w-72 bg-slate-950 border-r border-slate-800 h-screen p-6">

      <h1 className="text-cyan-400 text-2xl font-bold">

        AMR SMART OFFICE

      </h1>

      <nav className="mt-10 space-y-4">

        <Link href="/dashboard" className="flex gap-3 items-center text-white">
          <FaHome />
          Dashboard
        </Link>

        <Link href="/employees" className="flex gap-3 items-center text-white">
          <FaUsers />
          Employees
        </Link>

        <Link href="/attendance" className="flex gap-3 items-center text-white">
          <FaCalendarCheck />
          Attendance
        </Link>

        <Link href="/settings" className="flex gap-3 items-center text-white">
          <FaCog />
          Settings
        </Link>

      </nav>

    </aside>
  );
}