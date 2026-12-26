"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import {
  LayoutDashboard,
  Users,
  Clock3,
  CalendarCheck,
  Wallet,
  BarChart3,
  Settings,
  LogOut,
  MapPin,
  Smartphone,
  ChevronDown,
  ChevronRight,
  FileText,
  Banknote,
} from "lucide-react";

import { logout } from "@/services/authService";

type MenuChild = {
  title: string;
  href: string;
  icon: typeof Wallet;
};

type MenuItem = {
  title: string;
  href: string;
  icon: typeof Wallet;
  children?: never;
};

type MenuGroup = {
  title: string;
  icon: typeof Wallet;
  children: MenuChild[];
  href?: never;
};

type SidebarMenu = MenuItem | MenuGroup;

const menus: SidebarMenu[] = [
  {
    title: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Employees",
    href: "/admin/employees",
    icon: Users,
  },
  {
    title: "Attendance",
    href: "/admin/attendance",
    icon: Clock3,
  },
  {
    title: "Leave",
    href: "/admin/leave",
    icon: CalendarCheck,
  },
  {
    title: "Payroll",
    icon: Wallet,
    children: [
      {
        title: "Salary Structure",
        href: "/admin/payroll/salary-structure",
        icon: Wallet,
      },
      {
        title: "Payroll Processing",
        href: "/admin/payroll/payroll-processing",
        icon: FileText,
      },
      {
        title: "Employee Advances",
        href: "/admin/payroll/employee-advances",
        icon: Banknote,
      },
    ],
  },
  {
    title: "Reports",
    href: "/admin/reports",
    icon: BarChart3,
  },
  {
    title: "Device Requests",
    href: "/admin/device-requests",
    icon: Smartphone,
  },
  {
    title: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
  {
    title: "Sites",
    href: "/admin/settings/sites",
    icon: MapPin,
  },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [payrollOpen, setPayrollOpen] = useState(
    pathname.startsWith("/admin/payroll")
  );

  async function handleLogout() {
    try {
      await logout();
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  function hasMenuChildren(menu: SidebarMenu): menu is MenuGroup {
  return Array.isArray((menu as MenuGroup).children);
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
              Company Admin
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-5">
          <div className="space-y-2">
            {menus.map((menu) => {
              const Icon = menu.icon;

              const hasChildren = hasMenuChildren(menu);

              const active = hasChildren
                ? menu.children.some((child) => isActive(child.href))
                : isActive(menu.href);

              if (hasChildren) {
                return (
                  <div key={menu.title}>
                    <button
                      type="button"
                      onClick={() => setPayrollOpen(!payrollOpen)}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-3 transition ${
                        active
                          ? "bg-cyan-600 text-white"
                          : "text-slate-300 hover:bg-slate-800 hover:text-cyan-400"
                      }`}
                    >
                      <span className="flex items-center gap-4">
                        <Icon size={21} />
                        <span className="font-medium">
                          {menu.title}
                        </span>
                      </span>

                      {payrollOpen ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronRight size={18} />
                      )}
                    </button>

                    {payrollOpen && (
                      <div className="ml-5 mt-2 space-y-1 border-l border-slate-700 pl-4">
                        {menu.children.map((child) => {
                          const ChildIcon = child.icon;
                          const childActive = isActive(child.href);

                          return (
                            <Link
                              key={child.href}
                              href={child.href}
                              className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                                childActive
                                  ? "bg-cyan-500/15 text-cyan-400"
                                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
                              }`}
                            >
                              <ChildIcon size={18} />
                              {child.title}
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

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
  <div className="flex items-center gap-2 overflow-x-auto px-2 py-2">
    {menus.map((menu) => {
      const Icon = menu.icon;

      const hasChildren = hasMenuChildren(menu);

      const active = hasChildren
        ? menu.children.some((child) => isActive(child.href))
        : isActive(menu.href);

            if (hasChildren) {
              return (
                <button
                  key={menu.title}
                  type="button"
                  onClick={() => setPayrollOpen(!payrollOpen)}
                  className={`flex min-w-[68px] shrink-0 flex-col items-center gap-1 rounded-lg px-2 py-2 text-center ${
                    active ? "text-cyan-400" : "text-slate-400"
                  }`}
                >
                  <Icon size={21} />

                  <span className="text-[10px] font-medium">
                    Payroll
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={menu.title}
                href={menu.href}
                className={`flex min-w-[68px] shrink-0 flex-col items-center gap-1 rounded-lg px-2 py-2 text-center ${
                  active ? "text-cyan-400" : "text-slate-400"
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
            className="flex min-w-[68px] shrink-0 flex-col items-center gap-1 px-2 py-2 text-red-400"
          >
            <LogOut size={21} />

            <span className="text-[10px] font-medium">
              Logout
            </span>
          </button>
        </div>

        {payrollOpen && (
          <div className="absolute bottom-full left-0 w-full border-t border-slate-700 bg-slate-900 p-3 shadow-xl">
            {menus
              .filter(hasMenuChildren)
              .flatMap((menu) => menu.children)
              .map((child) => {
                const ChildIcon = child.icon;

                return (
                  <Link
                    key={child.href}
                    href={child.href}
                    onClick={() => setPayrollOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 ${
                      isActive(child.href)
                        ? "bg-cyan-500/15 text-cyan-400"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <ChildIcon size={18} />
                    {child.title}
                  </Link>
                );
              })}
          </div>
        )}
      </nav>
    </>
  );
}