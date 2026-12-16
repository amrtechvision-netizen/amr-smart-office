"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

import {
  getEmployeeById,
} from "@/services/employeeService";

import { Employee } from "@/types/employee";

export default function EmployeeDetails() {
  const params = useParams();

  const companyId =
    params.companyId as string;

  const employeeId =
    params.employeeId as string;

  const [employee, setEmployee] =
    useState<Employee | null>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    if (!employeeId) return;

    loadEmployee();
  }, [employeeId]);

  async function loadEmployee() {
    try {
      setLoading(true);

      const data =
        await getEmployeeById(employeeId);

      setEmployee(data);
    } catch (error) {
      console.error(
        "Failed to load employee:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-slate-400">
        Loading employee...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8">
        <h1 className="text-2xl font-bold">
          Employee Not Found
        </h1>

        <p className="mt-2 text-slate-400">
          This employee does not exist.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

          <div className="flex items-center gap-4">

            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cyan-600 text-2xl font-bold">
              {employee.firstName?.charAt(0)}
              {employee.lastName?.charAt(0)}
            </div>

            <div>

              <h1 className="text-3xl font-bold">
                {employee.fullName}
              </h1>

              <p className="mt-1 text-slate-400">
                {employee.designation}
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Employee ID:{" "}
                {employee.employeeId}
              </p>

            </div>

          </div>

          <div>

            <span className="rounded-full bg-green-500/10 px-4 py-2 text-sm font-medium text-green-400">
              {employee.status}
            </span>

          </div>

        </div>

      </div>

      {/* Personal Information */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-6 text-xl font-semibold">
          Personal Information
        </h2>

        <div className="grid gap-5 md:grid-cols-2">

          <div>
            <p className="text-sm text-slate-400">
              First Name
            </p>

            <p className="mt-1">
              {employee.firstName}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Last Name
            </p>

            <p className="mt-1">
              {employee.lastName}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Email
            </p>

            <p className="mt-1">
              {employee.email}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Phone
            </p>

            <p className="mt-1">
              {employee.phone}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Gender
            </p>

            <p className="mt-1">
              {employee.gender}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Date of Birth
            </p>

            <p className="mt-1">
              {employee.dob}
            </p>
          </div>

          <div className="md:col-span-2">
            <p className="text-sm text-slate-400">
              Address
            </p>

            <p className="mt-1">
              {employee.address}
            </p>
          </div>

        </div>

      </div>

      {/* Employment Information */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-6 text-xl font-semibold">
          Employment Information
        </h2>

        <div className="grid gap-5 md:grid-cols-2">

          <div>
            <p className="text-sm text-slate-400">
              Department
            </p>

            <p className="mt-1">
              {employee.department}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Designation
            </p>

            <p className="mt-1">
              {employee.designation}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Joining Date
            </p>

            <p className="mt-1">
              {employee.joiningDate}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Employment Type
            </p>

            <p className="mt-1">
              {employee.employmentType}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Company ID
            </p>

            <p className="mt-1">
              {employee.companyId}
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-400">
              Login UID
            </p>

            <p className="mt-1 break-all text-sm">
              {employee.uid}
            </p>
          </div>

        </div>

      </div>
      <Link
  href={`/superadmin/companies/${companyId}/employees/${employeeId}/edit`}
  className="inline-block rounded-xl bg-cyan-600 px-5 py-3 font-semibold hover:bg-cyan-700"
>
  ✏️ Edit Employee
</Link>

      {/* Back */}

      <Link
        href={`/superadmin/companies/${companyId}/employees`}
        className="inline-block rounded-xl bg-slate-800 px-5 py-3 font-medium hover:bg-slate-700"
      >
        ← Back to Employees
      </Link>

    </div>
  );
}