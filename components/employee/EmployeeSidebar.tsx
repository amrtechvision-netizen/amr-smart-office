"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

import {
  LayoutDashboard,
  Users,
  Clock3,
  CalendarCheck,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
} from "lucide-react";

import { logout } from "@/services/authService";

const menus = [
  {
    title: "Dashboard",
    href: "/employee/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "My Profile",
    href: "/employee/profile",
    icon: Users,
  },
  {
    title: "Attendance",
    href: "/employee/attendance",
    icon: Clock3,
  },
  {
    title: "Leave",
    href: "/employee/leave",
    icon: CalendarCheck,
  },
  {
    title: "Payroll",
    href: "/employee/payroll",
    icon: Wallet,
  },
  {
    title: "Settings",
    href: "/employee/settings",
    icon: Settings,
  },
];

const reportsMenu = {
  title: "Reports",
  href: "/employee/reports",
  icon: BarChart3,
};

export default function EmployeeSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const { employee, loading } = useAuth();

  // Reports permission
  const hasReportsPermission =
    employee?.permissions?.reports === true;

  // Permission ke according menu
  const visibleMenus = [
    ...menus.slice(0, 5),
    ...(hasReportsPermission ? [reportsMenu] : []),
    ...menus.slice(5),
  ];

  async function handleLogout() {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  function isActive(href: string) {
    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  }

  if (loading) {
    return null;
  }

  return (
    <>
      {/* Desktop Sidebar */}

      <aside className="fixed left-0 top-0 z-40 hidden h-screen w-72 flex-col border-r border-slate-800 bg-slate-900 md:flex">

        <div className="flex h-20 shrink-0 items-center justify-center border-b border-slate-800">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-cyan-400">
              AMR SMART OFFICE
            </h1>

            <p className="mt-1 text-xs text-slate-400">
              Employee
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-5">
          <div className="space-y-2">

            {visibleMenus.map((menu) => {
              const Icon = menu.icon;
              const active = isActive(menu.href);

              return (
                <Link
                  key={menu.title}
                  href={menu.href}
                  className={`flex items-center gap-4 rounded-xl px-4 py-3 transition ${
                    active
                      ? "bg-cyan-600 text-white shadow-lg"
                      : "text-slate-300 hover:bg-slate-800 hover:text-cyan-400"
                  }`}
                >
                  <Icon size={21} />

                  <span className="font-medium">
                    {menu.title}
                  </span>
                </Link>
              );
            })}

          </div>
        </nav>

        <div className="shrink-0 border-t border-slate-800 p-5">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-red-600 py-3 font-semibold text-white transition hover:bg-red-700"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}

      <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-slate-800 bg-slate-900 md:hidden">

        <div className="flex items-center gap-1 overflow-x-auto px-2 py-2">

          {visibleMenus.map((menu) => {
            const Icon = menu.icon;
            const active = isActive(menu.href);

            return (
              <Link
                key={menu.title}
                href={menu.href}
                className={`flex min-w-[68px] shrink-0 flex-col items-center gap-1 rounded-lg px-2 py-2 text-center transition ${
                  active
                    ? "text-cyan-400"
                    : "text-slate-400"
                }`}
              >
                <Icon size={21} />

                <span className="text-[10px] font-medium">
                  {menu.title}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            className="flex min-w-[68px] shrink-0 flex-col items-center gap-1 py-2 text-red-400"
          >
            <LogOut size={21} />

            <span className="text-[10px] font-medium">
              Logout
            </span>
          </button>

        </div>
      </nav>
    </>
  );
}