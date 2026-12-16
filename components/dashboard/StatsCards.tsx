"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Building2,
  ShieldCheck,
  Users,
  Clock3,
} from "lucide-react";

import DashboardCard from "./DashboardCard";
import { getDashboardStats } from "@/services/dashboardService";

export default function StatsCards() {
  const router = useRouter();

  const [stats, setStats] = useState({
    companies: 0,
    admins: 0,
    employees: 0,
    attendance: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const data = await getDashboardStats();

      setStats(data);
    } catch (error) {
      console.error(
        "Failed to load dashboard stats:",
        error
      );
    }
  }

  const cards = [
    {
      title: "Companies",
      value: stats.companies,
      color: "from-cyan-500 to-blue-600",
      icon: <Building2 size={34} />,

      onClick: () => {
        router.push(
          "/superadmin/companies"
        );
      },
    },

    {
      title: "Company Admins",
      value: stats.admins,
      color: "from-purple-500 to-indigo-600",
      icon: <ShieldCheck size={34} />,

      onClick: () => {
        /*
         * Company Admins company-wise hain.
         *
         * Isliye pehle Companies list open hogi.
         * Wahan se company select karke
         * uske admins dekhe ja sakte hain.
         */
        router.push(
          "/superadmin/companies"
        );
      },
    },

    {
      title: "Employees",
      value: stats.employees,
      color: "from-green-500 to-emerald-600",
      icon: <Users size={34} />,

      onClick: () => {
        /*
         * Employees bhi company-wise hain.
         */
        router.push(
          "/superadmin/companies"
        );
      },
    },

    {
      title: "Attendance Today",
      value: stats.attendance,
      color: "from-orange-500 to-red-500",
      icon: <Clock3 size={34} />,

      onClick: () => {
        /*
         * Attendance company-wise open hogi.
         * Pehle company select karenge.
         */
        router.push(
          "/superadmin/companies"
        );
      },
    },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <DashboardCard
          key={card.title}
          title={card.title}
          value={card.value}
          color={card.color}
          icon={card.icon}
          onClick={card.onClick}
        />
      ))}
    </div>
  );
}