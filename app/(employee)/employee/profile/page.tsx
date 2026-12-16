"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  UserCircle,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

export default function EmployeeProfilePage() {
  const { employee, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 text-white">
        <div className="rounded-2xl bg-slate-900 p-8">
          <p className="text-slate-400">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="min-h-screen bg-slate-950 p-8 text-white">
        <div className="rounded-2xl bg-slate-900 p-8">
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
    <div className="min-h-screen space-y-6 bg-slate-950 p-6 text-white md:p-8">

      {/* Header */}

      <div className="flex items-center gap-4">

        <Link
          href="/employee/dashboard"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 transition hover:bg-slate-800"
        >
          <ArrowLeft size={20} />
        </Link>

        <div>
          <h1 className="text-3xl font-bold">
            My Profile
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            View your employee information
          </p>
        </div>

      </div>

      {/* Profile Header */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col items-center gap-5 md:flex-row">

          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-cyan-600">
            <UserCircle size={56} />
          </div>

          <div className="text-center md:text-left">

            <h2 className="text-2xl font-bold">
              {employeeName || "Employee"}
            </h2>

            <p className="mt-1 text-slate-400">
              {employee.designation || "Employee"}
            </p>

            <p className="mt-2 text-sm text-cyan-400">
              Employee ID: {employee.employeeId || "-"}
            </p>

          </div>

          <div className="md:ml-auto">

            <span className="rounded-full bg-green-500/20 px-4 py-2 text-sm text-green-400">
              {employee.status || "Active"}
            </span>

          </div>

        </div>

      </div>

      {/* Personal Information */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-6 text-xl font-bold">
          Personal Information
        </h2>

        <div className="grid gap-5 md:grid-cols-2">

          <div className="flex gap-3">
            <UserCircle className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Full Name
              </p>

              <p className="mt-1 font-medium">
                {employeeName || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Mail className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Email
              </p>

              <p className="mt-1 font-medium">
                {employee.email || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Phone className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Phone
              </p>

              <p className="mt-1 font-medium">
                {employee.phone || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <CalendarDays className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Date of Birth
              </p>

              <p className="mt-1 font-medium">
                {employee.dob || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <UserCircle className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Gender
              </p>

              <p className="mt-1 font-medium">
                {employee.gender || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <MapPin className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Address
              </p>

              <p className="mt-1 font-medium">
                {employee.address || "-"}
              </p>
            </div>
          </div>

        </div>

      </div>

      {/* Employment Information */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-6 text-xl font-bold">
          Employment Information
        </h2>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

          <div className="flex gap-3">
            <Briefcase className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Department
              </p>

              <p className="mt-1 font-medium">
                {employee.department || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Briefcase className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Designation
              </p>

              <p className="mt-1 font-medium">
                {employee.designation || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Briefcase className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Employment Type
              </p>

              <p className="mt-1 font-medium">
                {employee.employmentType || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <CalendarDays className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Joining Date
              </p>

              <p className="mt-1 font-medium">
                {employee.joiningDate || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Briefcase className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Company
              </p>

              <p className="mt-1 font-medium">
                {employee.company?.companyName || "-"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Briefcase className="mt-1 text-cyan-400" />

            <div>
              <p className="text-sm text-slate-400">
                Company Code
              </p>

              <p className="mt-1 font-medium">
                {employee.company?.companyCode || "-"}
              </p>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}