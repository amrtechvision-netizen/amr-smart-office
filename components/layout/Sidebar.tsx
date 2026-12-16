"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRouter } from "next/navigation";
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

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-72 flex-col overflow-hidden border-r border-slate-800 bg-slate-900">

      {/* Logo */}

      <div className="h-20 flex items-center justify-center border-b border-slate-800">

        <div>

          <h1 className="text-2xl font-bold text-cyan-400">
            AMR SMART OFFICE
          </h1>

          <p className="text-xs text-slate-400 text-center mt-1">
            Super Admin
          </p>

        </div>

      </div>

      {/* Menu */}

      <nav className="flex-1 overflow-y-auto p-5 space-y-2">

        {menus.map((menu) => {
          const Icon = menu.icon;

          const active =
            pathname === menu.href;

          return (
            <Link
              key={menu.title}
              href={menu.href}
              className={`flex items-center gap-4 rounded-xl px-4 py-3 transition-all duration-200
              ${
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

      <div className="border-t border-slate-800 p-5">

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
  );
}