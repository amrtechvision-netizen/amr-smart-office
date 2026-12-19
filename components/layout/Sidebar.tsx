"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logout } from "@/services/authService";

import {
  LayoutDashboard,
  Building2,
  ShieldCheck,
  Users,
  Clock3,
  Wallet,
  CalendarCheck,
  BarChart3,
  Settings,
  LogOut,
  X,
} from "lucide-react";

const menus = [
  {
    title: "Dashboard",
    href: "/superadmin/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Companies",
    href: "/superadmin/companies",
    icon: Building2,
  },
  {
    title: "Company Admins",
    href: "/superadmin/company-admins",
    icon: ShieldCheck,
  },
  {
    title: "Employees",
    href: "/superadmin/employees",
    icon: Users,
  },
  {
    title: "Attendance",
    href: "/superadmin/attendance",
    icon: Clock3,
  },
  {
    title: "Payroll",
    href: "/superadmin/payroll",
    icon: Wallet,
  },
  {
    title: "Leave",
    href: "/superadmin/leave",
    icon: CalendarCheck,
  },
  {
    title: "Reports",
    href: "/superadmin/reports",
    icon: BarChart3,
  },
  {
    title: "Settings",
    href: "/superadmin/settings",
    icon: Settings,
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const openSidebar = () => setMobileOpen(true);
    const closeSidebar = () => setMobileOpen(false);

    window.addEventListener("open-mobile-sidebar", openSidebar);
    window.addEventListener("close-mobile-sidebar", closeSidebar);

    return () => {
      window.removeEventListener("open-mobile-sidebar", openSidebar);
      window.removeEventListener("close-mobile-sidebar", closeSidebar);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-50
          flex h-screen w-72 flex-col
          overflow-hidden border-r border-slate-800
          bg-slate-900
          transition-transform duration-300 ease-in-out
          ${
            mobileOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >
        {/* Logo */}
        <div className="flex h-20 shrink-0 items-center justify-center border-b border-slate-800">
          <div>
            <h1 className="text-2xl font-bold text-cyan-400">
              AMR SMART OFFICE
            </h1>

            <p className="mt-1 text-center text-xs text-slate-400">
              Super Admin
            </p>
          </div>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="absolute right-4 top-5 rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        {/* Menu */}
        <nav className="flex-1 space-y-2 overflow-y-auto p-5">
          {menus.map((menu) => {
            const Icon = menu.icon;

            const active = pathname === menu.href;

            return (
              <Link
                key={menu.title}
                href={menu.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200 ${
                  active
                    ? "bg-cyan-600 text-white shadow-lg"
                    : "text-slate-300 hover:bg-slate-800 hover:text-cyan-400"
                }`}
              >
                <Icon size={22} />

                <span className="font-medium">
                  {menu.title}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-slate-800 p-5">
          <button
            type="button"
            onClick={async () => {
              try {
                await logout();
                router.push("/login");
              } catch (error) {
                console.error("Logout failed:", error);
              }
            }}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-red-600 py-3 font-semibold transition hover:bg-red-700"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}