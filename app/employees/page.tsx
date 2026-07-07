"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  FaPlus,
  FaSearch,
  FaEdit,
  FaTrash,
  FaUserCircle,
} from "react-icons/fa";

interface Employee {
  id: string;
  employeeId: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  designation: string;
  status: string;
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const q = query(
      collection(db, "employees"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Employee[] = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...(doc.data() as Omit<Employee, "id">),
      }));

      setEmployees(list);
    });

    return () => unsubscribe();
  }, []);

  const filtered = employees.filter((emp) =>
    emp.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">

      <div className="flex flex-col md:flex-row justify-between gap-5">

        <div>
          <h1 className="text-4xl font-bold">
            Employees
          </h1>

          <p className="text-gray-400">
            Total Employees : {employees.length}
          </p>
        </div>

        <Link
          href="/employees/add"
          className="bg-cyan-500 px-5 py-3 rounded-lg hover:bg-cyan-600 flex items-center gap-2 w-fit"
        >
          <FaPlus />
          Add Employee
        </Link>

      </div>

      <div className="relative mt-8">

        <FaSearch className="absolute top-4 left-4 text-gray-500" />

        <input
          type="text"
          placeholder="Search Employee..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-900 rounded-lg pl-12 py-3 outline-none"
        />

      </div>

      <div className="overflow-x-auto mt-8 rounded-xl">

        <table className="w-full">

          <thead className="bg-slate-800">

            <tr>

              <th className="p-4">Photo</th>

              <th className="p-4 text-left">
                Employee ID
              </th>

              <th className="p-4 text-left">
                Name
              </th>

              <th className="p-4 text-left">
                Department
              </th>

              <th className="p-4 text-left">
                Designation
              </th>

              <th className="p-4 text-left">
                Status
              </th>

              <th className="p-4">
                Action
              </th>

            </tr>

          </thead>

          <tbody>

            {filtered.map((emp) => (

              <tr
                key={emp.id}
                className="border-b border-slate-800 hover:bg-slate-900"
              >

                <td className="p-4 text-center">

                  <FaUserCircle
                    size={40}
                    className="text-cyan-400 mx-auto"
                  />

                </td>

                <td className="p-4">
                  {emp.employeeId}
                </td>

                <td className="p-4">
                  {emp.name}
                </td>

                <td className="p-4">
                  {emp.department}
                </td>

                <td className="p-4">
                  {emp.designation}
                </td>

                <td className="p-4">

                  <span
                    className={`px-3 py-1 rounded-full text-sm ${
                      emp.status === "Active"
                        ? "bg-green-600"
                        : "bg-red-600"
                    }`}
                  >
                    {emp.status}
                  </span>

                </td>

                <td className="p-4">

                  <div className="flex gap-3 justify-center">

                    <button>

                      <FaEdit className="text-yellow-400" />

                    </button>

                    <button>

                      <FaTrash className="text-red-500" />

                    </button>

                  </div>

                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </main>
  );
}