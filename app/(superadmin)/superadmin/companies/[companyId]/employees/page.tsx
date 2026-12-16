"use client";

import {
  getEmployeesByCompany,
  deleteEmployee,
} from "@/services/employeeService";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

type Employee = {
  id: string;
  employeeId?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  employmentType?: string;
  status?: string;
  role?: string;
};

export default function EmployeeListPage() {
  const params = useParams();

  const companyId = params.companyId as string;

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!companyId) return;

    loadEmployees();
  }, [companyId]);

  async function loadEmployees() {
    try {
      setLoading(true);

      const normalizedCompanyId =
        companyId.trim().toUpperCase();

      console.log(
        "Loading employees for company:",
        normalizedCompanyId
      );

      /*
       * IMPORTANT:
       *
       * getEmployeesByCompany() already filters:
       *
       * companyId == current company
       * role == "employee"
       *
       * Therefore Company Admins will NOT appear here.
       */
      const data =
        await getEmployeesByCompany(
          normalizedCompanyId
        );

      console.log(
        "Employees returned:",
        data
      );

      setEmployees(data as Employee[]);
    } catch (error) {
      console.error(
        "Failed to load employees:",
        error
      );

      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }

  const filteredEmployees =
    employees.filter((employee) => {
      const text =
        search.trim().toLowerCase();

      const name =
        employee.fullName ||
        `${employee.firstName || ""} ${
          employee.lastName || ""
        }`.trim();

      return (
        name.toLowerCase().includes(text) ||
        employee.employeeId
          ?.toLowerCase()
          .includes(text) ||
        employee.email
          ?.toLowerCase()
          .includes(text) ||
        employee.department
          ?.toLowerCase()
          .includes(text) ||
        employee.designation
          ?.toLowerCase()
          .includes(text)
      );
    });

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <h1 className="text-3xl font-bold text-white">
            Employees
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage company employees
          </p>
        </div>

        <Link
          href={`/superadmin/companies/${companyId}/employees/create`}
          className="rounded-xl bg-cyan-600 px-6 py-3 text-center font-semibold text-white transition hover:bg-cyan-700"
        >
          + Add Employee
        </Link>

      </div>

      {/* ================================================= */}
      {/* SEARCH */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-5">

        <input
          type="text"
          placeholder="Search employees..."
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-500"
        />

      </div>

      {/* ================================================= */}
      {/* EMPLOYEE TABLE */}
      {/* ================================================= */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        {loading ? (

          <div className="p-8 text-center text-slate-400">
            Loading employees...
          </div>

        ) : filteredEmployees.length === 0 ? (

          <div className="p-10 text-center">

            <p className="text-lg font-semibold text-white">
              No Employees Found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              Create your first employee to get started.
            </p>

            <Link
              href={`/superadmin/companies/${companyId}/employees/create`}
              className="mt-5 inline-block rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700"
            >
              + Add Employee
            </Link>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Employee ID
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Name
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Email
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Department
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Designation
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Status
                  </th>

                  <th className="px-5 py-4 text-center text-sm font-semibold text-white">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {filteredEmployees.map(
                  (employee) => {

                    const name =
                      employee.fullName ||
                      `${employee.firstName || ""} ${
                        employee.lastName || ""
                      }`.trim();

                    return (

                      <tr
                        key={employee.id}
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        {/* Employee ID */}

                        <td className="px-5 py-4 font-medium text-white">
                          {employee.employeeId || "-"}
                        </td>

                        {/* Name */}

                        <td className="px-5 py-4 text-white">
                          {name || "-"}
                        </td>

                        {/* Email */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.email || "-"}
                        </td>

                        {/* Department */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.department || "-"}
                        </td>

                        {/* Designation */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.designation || "-"}
                        </td>

                        {/* Status */}

                        <td className="px-5 py-4">

                          <span
                            className={
                              employee.status ===
                              "Active"
                                ? "rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400"
                                : "rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400"
                            }
                          >
                            {employee.status ||
                              "Inactive"}
                          </span>

                        </td>

                        {/* Actions */}

                        <td className="px-5 py-4">

                          <div className="flex justify-center gap-3">

                            {/* View */}

                            <Link
                              href={`/superadmin/companies/${companyId}/employees/${employee.id}`}
                              title="View Employee"
                              className="rounded-lg bg-cyan-600 p-2 text-white transition hover:bg-cyan-700"
                            >
                              👁️
                            </Link>

                            {/* Edit */}

                            <Link
                              href={`/superadmin/companies/${companyId}/employees/${employee.id}/edit`}
                              title="Edit Employee"
                              className="rounded-lg bg-yellow-600 p-2 text-white transition hover:bg-yellow-700"
                            >
                              ✏️
                            </Link>

                            {/* Delete */}

                            <button
                              type="button"
                              title="Delete Employee"
                              onClick={async () => {

                                const confirmed =
                                  window.confirm(
                                    "Are you sure you want to delete this employee?"
                                  );

                                if (!confirmed) {
                                  return;
                                }

                                try {

                                  await deleteEmployee(
                                    employee.id
                                  );

                                  alert(
                                    "Employee deleted successfully"
                                  );

                                  await loadEmployees();

                                } catch (error) {

                                  console.error(
                                    "Failed to delete employee:",
                                    error
                                  );

                                  alert(
                                    "Failed to delete employee"
                                  );
                                }

                              }}
                              className="rounded-lg bg-red-600 p-2 text-white transition hover:bg-red-700"
                            >
                              🗑️
                            </button>

                          </div>

                        </td>

                      </tr>

                    );
                  }
                )}

              </tbody>

            </table>

          </div>

        )}

      </div>

    </div>
  );
}