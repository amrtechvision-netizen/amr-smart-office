"use client";

import Link from "next/link";
import {
  CalendarCheck,
  Clock3,
  FileText,
  UserCircle,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

export default function EmployeeDashboard() {
  const { employee, loading } = useAuth();

  if (loading) {
    return (
      <div className="w-full p-4 text-white sm:p-6">
        <div className="rounded-2xl bg-slate-900 p-6 sm:p-8">
          <p className="text-slate-400">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="w-full p-4 text-white sm:p-6">
        <div className="rounded-2xl bg-slate-900 p-6 sm:p-8">
          <h1 className="text-xl font-semibold">
            Employee not found
          </h1>
        </div>
      </div>
    );
  }

  const employeeName =
    employee.fullName ||
    `${employee.firstName || ""} ${
      employee.lastName || ""
    }`.trim();

  return (
    <div className="w-full space-y-5 text-white sm:space-y-6">

      {/* Header */}

      <div className="rounded-2xl bg-slate-900 p-4 sm:p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="min-w-0">

            <p className="text-sm text-slate-400">
              Welcome back
            </p>

            <h1 className="mt-1 break-words text-2xl font-bold sm:text-3xl">
              {employeeName || "Employee"}
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Employee ID:{" "}
              <span className="text-cyan-400">
                {employee.employeeId || "-"}
              </span>
            </p>

          </div>

          <div className="flex items-center gap-3">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-cyan-600">
              <UserCircle size={28} />
            </div>

            <div className="min-w-0">

              <p className="font-semibold">
                {employee.designation || "Employee"}
              </p>

              <p className="text-sm text-slate-400">
                {employee.department || "-"}
              </p>

            </div>

          </div>

        </div>

      </div>

      {/* Employee Information */}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">

        <div className="min-w-0 rounded-2xl bg-slate-900 p-4 sm:p-5">

          <p className="text-xs text-slate-400 sm:text-sm">
            Department
          </p>

          <h2 className="mt-2 break-words text-base font-semibold sm:text-xl">
            {employee.department || "-"}
          </h2>

        </div>

        <div className="min-w-0 rounded-2xl bg-slate-900 p-4 sm:p-5">

          <p className="text-xs text-slate-400 sm:text-sm">
            Designation
          </p>

          <h2 className="mt-2 break-words text-base font-semibold sm:text-xl">
            {employee.designation || "-"}
          </h2>

        </div>

        <div className="min-w-0 rounded-2xl bg-slate-900 p-4 sm:p-5">

          <p className="text-xs text-slate-400 sm:text-sm">
            Employment Type
          </p>

          <h2 className="mt-2 break-words text-base font-semibold sm:text-xl">
            {employee.employmentType || "-"}
          </h2>

        </div>

        <div className="min-w-0 rounded-2xl bg-slate-900 p-4 sm:p-5">

          <p className="text-xs text-slate-400 sm:text-sm">
            Status
          </p>

          <span className="mt-3 inline-block rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400 sm:text-sm">
            {employee.status || "Active"}
          </span>

        </div>

      </div>

      {/* Quick Actions */}

      <div>

        <h2 className="mb-4 text-lg font-bold sm:text-xl">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">

          {/* Attendance */}

          <Link
            href="/employee/attendance"
            className="group rounded-2xl bg-slate-900 p-4 transition hover:bg-slate-800 sm:p-6"
          >

            <Clock3
              size={28}
              className="text-cyan-400 transition group-hover:scale-110"
            />

            <h3 className="mt-4 text-lg font-semibold">
              Attendance
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              View your attendance records.
            </p>

          </Link>

          {/* Leave */}

          <Link
            href="/employee/leave"
            className="group rounded-2xl bg-slate-900 p-4 transition hover:bg-slate-800 sm:p-6"
          >

            <CalendarCheck
              size={28}
              className="text-cyan-400 transition group-hover:scale-110"
            />

            <h3 className="mt-4 text-lg font-semibold">
              Leave
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Apply for leave and check leave status.
            </p>

          </Link>

          {/* Profile */}

          <Link
            href="/employee/profile"
            className="group rounded-2xl bg-slate-900 p-4 transition hover:bg-slate-800 sm:p-6"
          >

            <UserCircle
              size={28}
              className="text-cyan-400 transition group-hover:scale-110"
            />

            <h3 className="mt-4 text-lg font-semibold">
              My Profile
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              View and manage your employee profile.
            </p>

          </Link>

          {/* Payroll */}

          <Link
            href="/employee/payroll"
            className="group rounded-2xl bg-slate-900 p-4 transition hover:bg-slate-800 sm:p-6"
          >

            <FileText
              size={28}
              className="text-cyan-400 transition group-hover:scale-110"
            />

            <h3 className="mt-4 text-lg font-semibold">
              Payroll
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              View salary and payroll information.
            </p>

          </Link>

        </div>

      </div>

    </div>
  );
}