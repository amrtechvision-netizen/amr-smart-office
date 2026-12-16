"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Eye,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  getAllEmployees,
  deleteEmployee,
} from "@/services/employeeService";

import { Employee } from "@/types/employee";

export default function SuperAdminEmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEmployees();
  }, []);

  async function loadEmployees() {
    try {
      setLoading(true);

      const data = await getAllEmployees();

      setEmployees(data);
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

  async function handleDelete(
    employee: Employee
  ) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${
        employee.employeeId || "this employee"
      }?`
    );

    if (!confirmed) {
      return;
    }

    if (!employee.id) {
      alert("Employee ID is missing");
      return;
    }

    try {
      await deleteEmployee(employee.id);

      await loadEmployees();

      alert(
        "Employee deleted successfully"
      );
    } catch (error) {
      console.error(
        "Failed to delete employee:",
        error
      );

      alert(
        "Failed to delete employee"
      );
    }
  }

  const filteredEmployees =
    employees.filter((employee) => {
      const searchText =
        search.trim().toLowerCase();

      if (!searchText) {
        return true;
      }

      const fullName =
        employee.fullName ||
        `${employee.firstName || ""} ${
          employee.lastName || ""
        }`.trim();

      return (
        fullName
          .toLowerCase()
          .includes(searchText) ||
        employee.employeeId
          ?.toLowerCase()
          .includes(searchText) ||
        employee.email
          ?.toLowerCase()
          .includes(searchText) ||
        employee.phone
          ?.toLowerCase()
          .includes(searchText) ||
        employee.companyId
          ?.toLowerCase()
          .includes(searchText) ||
        employee.department
          ?.toLowerCase()
          .includes(searchText) ||
        employee.designation
          ?.toLowerCase()
          .includes(searchText)
      );
    });

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div>
        <h1 className="text-3xl font-bold text-white">
          All Employees
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Manage employees across all companies
        </p>
      </div>

      {/* STATS */}

      <div className="grid gap-5 md:grid-cols-2">

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <p className="text-sm text-slate-400">
            Total Employees
          </p>

          <h2 className="mt-2 text-4xl font-bold text-cyan-400">
            {employees.length}
          </h2>

        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

          <p className="text-sm text-slate-400">
            Companies
          </p>

          <h2 className="mt-2 text-4xl font-bold text-indigo-400">
            {
              new Set(
                employees
                  .map(
                    (employee) =>
                      employee.companyId
                  )
                  .filter(Boolean)
              ).size
            }
          </h2>

        </div>

      </div>

      {/* SEARCH */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-500"
          />

          <input
            type="text"
            placeholder="Search by employee, company ID, email, department..."
            value={search}
            onChange={(e) =>
              setSearch(e.target.value)
            }
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none placeholder:text-slate-500 focus:border-cyan-500"
          />

        </div>

      </div>

      {/* TABLE */}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">

        {loading ? (

          <div className="p-10 text-center text-slate-400">
            Loading employees...
          </div>

        ) : filteredEmployees.length === 0 ? (

          <div className="p-10 text-center">

            <p className="text-lg font-semibold text-white">
              No Employees Found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              No employees are available.
            </p>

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
                    Company ID
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Email
                  </th>

                  <th className="px-5 py-4 text-sm font-semibold text-white">
                    Phone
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

                    const fullName =
                      employee.fullName ||
                      `${employee.firstName || ""} ${
                        employee.lastName || ""
                      }`.trim();

                    return (
                      <tr
                        key={employee.id}
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        {/* EMPLOYEE ID */}

                        <td className="px-5 py-4">

                          <span className="font-mono font-semibold text-cyan-400">
                            {employee.employeeId || "-"}
                          </span>

                        </td>

                        {/* NAME */}

                        <td className="px-5 py-4 font-semibold text-white">
                          {fullName || "-"}
                        </td>

                        {/* COMPANY ID */}

                        <td className="px-5 py-4">

                          <span className="font-mono font-semibold text-indigo-400">
                            {employee.companyId || "-"}
                          </span>

                        </td>

                        {/* EMAIL */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.email || "-"}
                        </td>

                        {/* PHONE */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.phone || "-"}
                        </td>

                        {/* DEPARTMENT */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.department || "-"}
                        </td>

                        {/* DESIGNATION */}

                        <td className="px-5 py-4 text-slate-300">
                          {employee.designation || "-"}
                        </td>

                        {/* STATUS */}

                        <td className="px-5 py-4">

                          <span
                            className={
                              employee.status ===
                              "Active"
                                ? "rounded-full bg-green-500/20 px-3 py-1 text-xs font-medium text-green-400"
                                : "rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-400"
                            }
                          >
                            {employee.status ||
                              "Inactive"}
                          </span>

                        </td>

                        {/* ACTIONS */}

<td className="px-5 py-4">

  <div className="flex justify-center gap-2">

    {/* VIEW EMPLOYEE */}

    <Link
  href={`/superadmin/employees/${employee.id}`}
  title="View Employee"
  className="rounded-lg bg-cyan-600 p-2 text-white transition hover:bg-cyan-700"
>
  👁️
</Link>

    {/* EDIT EMPLOYEE */}

    <Link
      href={`/superadmin/companies/${employee.companyId}/employees/${employee.id}/edit`}
      title="Edit Employee"
      className="rounded-lg bg-yellow-600 p-2 text-white transition hover:bg-yellow-700"
    >
      <Pencil size={17} />
    </Link>

    {/* DELETE EMPLOYEE */}

    <button
      type="button"
      title="Delete Employee"
      onClick={() =>
        handleDelete(employee)
      }
      className="rounded-lg bg-red-600 p-2 text-white transition hover:bg-red-700"
    >
      <Trash2 size={17} />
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