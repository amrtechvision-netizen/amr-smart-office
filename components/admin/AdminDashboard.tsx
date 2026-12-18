"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";

import {
  Users,
  UserCheck,
  Clock3,
  CalendarDays,
  Building2,
  MapPin,
} from "lucide-react";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export default function AdminDashboard() {
  const { employee, loading: authLoading } = useAuth();

  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    todayPresent: 0,
    todayAbsent: 0,
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;

    if (!employee?.companyId) {
      setLoading(false);
      return;
    }

    loadDashboard();
  }, [employee, authLoading]);

  async function loadDashboard() {
    if (!employee?.companyId) return;

    try {
      setLoading(true);

      // Today's local date
      const now = new Date();

      const today =
        `${now.getFullYear()}-${String(
          now.getMonth() + 1
        ).padStart(2, "0")}-${String(
          now.getDate()
        ).padStart(2, "0")}`;

      // Fetch company employees
      const employeesQuery = query(
        collection(db, "employees"),
        where("companyId", "==", employee.companyId)
      );

      const employeesSnapshot = await getDocs(
        employeesQuery
      );

      const employees = employeesSnapshot.docs.map(
        (doc) => ({
          id: doc.id,
          ...doc.data(),
        })
      ) as any[];

      // Only actual employees
      const onlyEmployees = employees.filter(
        (emp) => emp.role === "employee"
      );

      // Active employees only
      const activeEmployees = onlyEmployees.filter(
        (emp) => emp.status === "Active"
      );

      // Fetch today's attendance for this company
      const attendanceQuery = query(
        collection(db, "attendance"),
        where("companyId", "==", employee.companyId),
        where("date", "==", today)
      );

      const attendanceSnapshot = await getDocs(
        attendanceQuery
      );

      // Count each employee only once
      const presentEmployeeIds = new Set<string>();

      attendanceSnapshot.docs.forEach((attendanceDoc) => {
        const attendance = attendanceDoc.data();

        if (
          attendance.type === "punch-in" &&
          attendance.employeeId
        ) {
          presentEmployeeIds.add(
            String(attendance.employeeId)
          );
        }
      });

      const todayPresent = presentEmployeeIds.size;

      setStats({
        totalEmployees: onlyEmployees.length,
        activeEmployees: activeEmployees.length,
        todayPresent,
        todayAbsent: Math.max(
  0,
  activeEmployees.length - todayPresent
),
      });

    } catch (error) {
      console.error(
        "Failed to load admin dashboard:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        Loading Dashboard...
      </div>
    );
  }

  if (!employee) {
    return null;
  }

  return (
    <div className="w-full space-y-5 sm:space-y-6">

      {/* Header */}

      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Company Dashboard
        </h1>

        <p className="mt-1 text-sm text-slate-400 sm:text-base">
          Welcome, {employee.name}
        </p>
      </div>

      {/* Company Info */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div className="flex min-w-0 items-center gap-3 sm:gap-4">

            <div className="shrink-0 rounded-xl bg-cyan-600/20 p-3">
              <Building2
                size={28}
                className="text-cyan-400"
              />
            </div>

            <div className="min-w-0">
              <p className="text-sm text-slate-400">
                Company
              </p>

              <h2 className="break-words text-lg font-bold text-white sm:text-xl">
                {employee.company?.companyName ||
                  employee.companyCode ||
                  "Company"}
              </h2>
            </div>

          </div>

          <div className="flex items-center gap-2 text-sm text-slate-400">
            <MapPin size={18} className="shrink-0" />
            Company Admin
          </div>

        </div>

      </div>

      {/* Stats */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total Employees"
          value={stats.totalEmployees}
          icon={Users}
          iconClass="text-cyan-400"
          bgClass="bg-cyan-500/10"
        />

        <StatCard
          title="Active Employees"
          value={stats.activeEmployees}
          icon={UserCheck}
          iconClass="text-green-400"
          bgClass="bg-green-500/10"
        />

        <StatCard
          title="Today's Present"
          value={stats.todayPresent}
          icon={Clock3}
          iconClass="text-blue-400"
          bgClass="bg-blue-500/10"
        />

        <StatCard
          title="Today's Absent"
          value={stats.todayAbsent}
          icon={CalendarDays}
          iconClass="text-orange-400"
          bgClass="bg-orange-500/10"
        />

      </div>

      {/* Quick Sections */}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 sm:gap-6">

        {/* Attendance */}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">

          <h2 className="text-lg font-bold text-white sm:text-xl">
            Attendance
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Manage employee attendance,
            site assignments and shifts.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">

            <div className="rounded-xl bg-slate-800 p-3 sm:p-4">
              <p className="text-xs text-slate-400 sm:text-sm">
                Present
              </p>

              <p className="mt-1 text-2xl font-bold text-green-400">
                {stats.todayPresent}
              </p>
            </div>

            <div className="rounded-xl bg-slate-800 p-3 sm:p-4">
              <p className="text-xs text-slate-400 sm:text-sm">
                Absent
              </p>

              <p className="mt-1 text-2xl font-bold text-orange-400">
                {stats.todayAbsent}
              </p>
            </div>

          </div>

        </div>

        {/* Employees */}

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6">

          <h2 className="text-lg font-bold text-white sm:text-xl">
            Employees
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Create employees and manage
            employee information.
          </p>

          <div className="mt-5 flex items-center gap-3">

            <Users
              size={30}
              className="shrink-0 text-cyan-400"
            />

            <div>
              <p className="text-sm text-slate-400">
                Active workforce
              </p>

              <p className="text-2xl font-bold text-white">
                {stats.activeEmployees}
              </p>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  iconClass,
  bgClass,
}: {
  title: string;
  value: number;
  icon: any;
  iconClass: string;
  bgClass: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-5">

      <div className="flex items-center justify-between gap-3">

        <div className="min-w-0">
          <p className="text-xs text-slate-400 sm:text-sm">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            {value}
          </p>
        </div>

        <div className={`shrink-0 rounded-xl p-3 ${bgClass}`}>
          <Icon
            size={24}
            className={iconClass}
          />
        </div>

      </div>

    </div>
  );
}