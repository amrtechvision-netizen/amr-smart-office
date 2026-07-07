"use client";

import Sidebar from "@/components/dashboard/Sidebar";
import DashboardCard from "@/components/dashboard/DashboardCard";

import {
  FaUsers,
  FaUserCheck,
  FaUserTimes,
  FaClock,
} from "react-icons/fa";

export default function Dashboard() {
  return (
    <div className="flex bg-slate-950 min-h-screen">

      <Sidebar />

      <main className="flex-1 p-8">

        <h1 className="text-4xl font-bold text-white">

          Dashboard

        </h1>

        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6 mt-8">

          <DashboardCard
            title="Employees"
            value={50}
            icon={<FaUsers />}
            color="text-cyan-400"
          />

          <DashboardCard
            title="Present"
            value={43}
            icon={<FaUserCheck />}
            color="text-green-400"
          />

          <DashboardCard
            title="Absent"
            value={7}
            icon={<FaUserTimes />}
            color="text-red-400"
          />

          <DashboardCard
            title="Late"
            value={4}
            icon={<FaClock />}
            color="text-yellow-400"
          />

        </div>

      </main>

    </div>
  );
}