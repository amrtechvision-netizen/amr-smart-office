"use client";

import { useState } from "react";
import { collection, addDoc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useRouter } from "next/navigation";

export default function AddEmployeePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    department: "",
    designation: "",
    joiningDate: "",
    salary: "",
    status: "Active",
  });

  async function saveEmployee(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);

      const snapshot = await getDocs(collection(db, "employees"));

      const employeeId = `AMR${String(snapshot.size + 1).padStart(4, "0")}`;

      await addDoc(collection(db, "employees"), {
        employeeId,
        ...form,
        salary: Number(form.salary),
        createdAt: new Date(),
      });

      alert("Employee Added Successfully");

      router.push("/employees");
    } catch (error) {
      console.error(error);
      alert("Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white p-8">

      <h1 className="text-4xl font-bold mb-8">
        Add Employee
      </h1>

      <form
        onSubmit={saveEmployee}
        className="grid md:grid-cols-2 gap-5"
      >
        <input
          placeholder="Full Name"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({ ...form, name: e.target.value })
          }
        />

        <input
          type="email"
          placeholder="Email"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({ ...form, email: e.target.value })
          }
        />

        <input
          placeholder="Phone"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({ ...form, phone: e.target.value })
          }
        />

        <input
          placeholder="Department"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({ ...form, department: e.target.value })
          }
        />

        <input
          placeholder="Designation"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({
              ...form,
              designation: e.target.value,
            })
          }
        />

        <input
          type="date"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({
              ...form,
              joiningDate: e.target.value,
            })
          }
        />

        <input
          type="number"
          placeholder="Salary"
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({
              ...form,
              salary: e.target.value,
            })
          }
        />

        <select
          className="bg-slate-800 p-3 rounded-lg"
          onChange={(e) =>
            setForm({
              ...form,
              status: e.target.value,
            })
          }
        >
          <option>Active</option>
          <option>Inactive</option>
        </select>

        <button
          disabled={loading}
          className="md:col-span-2 bg-cyan-500 hover:bg-cyan-600 rounded-lg py-4 text-lg"
        >
          {loading ? "Saving..." : "Save Employee"}
        </button>
      </form>

    </main>
  );
}