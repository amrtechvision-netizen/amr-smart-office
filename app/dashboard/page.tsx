"use client";

import DashboardCard from "@/components/dashboard/DashboardCard";

import {
  FaUsers,
  FaUserCheck,
  FaUserTimes,
  FaClock,
} from "react-icons/fa";

export default function Dashboard() {
  return (
    <div className="w-full min-w-0">

      {/* Dashboard Heading */}
      <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">
        Dashboard
      </h1>

      {/* Dashboard Cards */}
      <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4 xl:gap-6">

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

    </div>
  );
}