"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Eye, Pencil } from "lucide-react";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

type Employee = {
  id: string;
  employeeId?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  status?: string;
  role?: string;
  companyId?: string;
};

export default function AdminEmployeeList() {
  const {
    employee,
    loading: authLoading,
  } = useAuth();

  const [employees, setEmployees] =
    useState<Employee[]>([]);

  const [search, setSearch] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    if (authLoading) {
      return;
    }

    if (!employee?.companyId) {
      setEmployees([]);
      setLoading(false);
      return;
    }

    loadEmployees(
      employee.companyId
    );
  }, [
    employee,
    authLoading,
  ]);

  async function loadEmployees(
    companyId: string
  ) {
    try {
      setLoading(true);

      const normalizedCompanyId =
        companyId
          .trim()
          .toUpperCase();

      console.log(
        "================================"
      );

      console.log(
        "EMPLOYEE LIST COMPANY:",
        normalizedCompanyId
      );

      /**
       * Get company records.
       *
       * We intentionally fetch all records
       * of this company first.
       *
       * Then we decide locally which records
       * are real employees.
       */
      const q = query(
        collection(db, "employees"),
        where(
          "companyId",
          "==",
          normalizedCompanyId
        )
      );

      const snapshot =
        await getDocs(q);

      console.log(
        "TOTAL COMPANY RECORDS:",
        snapshot.size
      );

      const allRecords =
        snapshot.docs.map(
          (employeeDoc) => {
            const data =
              employeeDoc.data();

            console.log(
              "FIRESTORE RECORD:",
              {
                firestoreId:
                  employeeDoc.id,

                employeeId:
                  data.employeeId,

                name:
                  data.name,

                fullName:
                  data.fullName,

                role:
                  data.role,

                companyId:
                  data.companyId,
              }
            );

            return {
              id: employeeDoc.id,
              ...data,
            } as Employee;
          }
        );

      /**
       * ONLY REAL EMPLOYEES
       *
       * Admin:
       * role = admin
       * employeeId = ADMIN0001
       *
       * Employee:
       * role = employee
       * employeeId = EMP0001
       */
      const employeeRecords =
        allRecords.filter(
          (record) => {
            const role =
              typeof record.role ===
              "string"
                ? record.role
                    .trim()
                    .toLowerCase()
                : "";

            const employeeId =
              typeof record.employeeId ===
              "string"
                ? record.employeeId
                    .trim()
                    .toUpperCase()
                : "";

            /**
             * Admin records are NEVER
             * allowed here.
             */
            if (
              role === "admin"
            ) {
              return false;
            }

            if (
              employeeId.startsWith(
                "ADMIN"
              )
            ) {
              return false;
            }

            /**
             * Only role = employee.
             */
            if (
              role !== "employee"
            ) {
              return false;
            }

            return true;
          }
        );

      console.log(
        "FINAL EMPLOYEE RECORDS:",
        employeeRecords
      );

      console.log(
        "FINAL EMPLOYEE COUNT:",
        employeeRecords.length
      );

      console.log(
        "================================"
      );

      setEmployees(
        employeeRecords
      );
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
    employees.filter(
      (emp) => {
        const text =
          search
            .trim()
            .toLowerCase();

        const name =
          emp.fullName ||
          emp.name ||
          `${emp.firstName || ""} ${
            emp.lastName || ""
          }`;

        return (
          name
            .toLowerCase()
            .includes(text) ||

          emp.employeeId
            ?.toLowerCase()
            .includes(text) ||

          emp.email
            ?.toLowerCase()
            .includes(text) ||

          emp.department
            ?.toLowerCase()
            .includes(text) ||

          emp.designation
            ?.toLowerCase()
            .includes(text)
        );
      }
    );

  if (authLoading) {
    return (
      <div className="p-8 text-slate-400">
        Loading...
      </div>
    );
  }

  if (!employee?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <p className="text-slate-400">
          Company information not found.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>
          <h1 className="text-3xl font-bold text-white">
            Employees
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage employees of your company
          </p>
        </div>

        <Link
          href="/admin/employees/create"
          className="rounded-xl bg-cyan-600 px-5 py-3 text-center font-semibold text-white transition hover:bg-cyan-700"
        >
          + Add Employee
        </Link>

      </div>

      {/* Search */}

      <div className="rounded-2xl bg-slate-900 p-5">

        <div className="relative">

          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            value={search}
            onChange={(e) =>
              setSearch(
                e.target.value
              )
            }
            placeholder="Search employees..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-cyan-500"
          />

        </div>

      </div>

      {/* Table */}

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
              Create your first employee.
            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">

                <tr>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Employee ID
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Name
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Department
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Designation
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Status
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Actions
                  </th>

                </tr>

              </thead>

              <tbody>

                {filteredEmployees.map(
                  (emp) => {

                    const name =
                      emp.fullName ||
                      emp.name ||
                      `${emp.firstName || ""} ${
                        emp.lastName || ""
                      }`;

                    return (
                      <tr
                        key={emp.id}
                        className="border-b border-slate-800 transition hover:bg-slate-800/60"
                      >

                        <td className="px-5 py-4 font-medium text-white">
                          {emp.employeeId || "-"}
                        </td>

                        <td className="px-5 py-4 text-white">
                          {name}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {emp.department || "-"}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {emp.designation || "-"}
                        </td>

                        <td className="px-5 py-4">

                          <span
                            className={
                              emp.status ===
                              "Active"
                                ? "rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400"
                                : "rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400"
                            }
                          >
                            {emp.status ||
                              "Inactive"}
                          </span>

                        </td>

                        <td className="px-5 py-4">

                          <div className="flex gap-3">

                            <Link
                              href={`/admin/employees/${emp.id}`}
                              title="View"
                              className="rounded-lg p-2 transition hover:bg-slate-800"
                            >
                              <Eye
                                size={19}
                                className="text-cyan-400"
                              />
                            </Link>

                            <Link
                              href={`/admin/employees/${emp.id}/edit`}
                              title="Edit"
                              className="rounded-lg p-2 transition hover:bg-slate-800"
                            >
                              <Pencil
                                size={19}
                                className="text-yellow-400"
                              />
                            </Link>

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