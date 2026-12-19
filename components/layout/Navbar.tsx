"use client";

import {
  Bell,
  Search,
  Menu,
  Building2,
} from "lucide-react";

export default function Navbar() {
  const handleMenuClick = () => {
    window.dispatchEvent(
      new Event("open-mobile-sidebar")
    );
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 sm:h-20 w-full items-center justify-between border-b border-slate-800 bg-slate-950/95 px-3 sm:px-4 md:px-6 backdrop-blur">

      {/* Left */}
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">

        {/* Mobile Sidebar Button */}
        <button
          type="button"
          onClick={handleMenuClick}
          aria-label="Open sidebar"
          className="flex shrink-0 items-center justify-center rounded-lg border border-slate-700 p-2 text-white transition hover:bg-slate-800 lg:hidden"
        >
          <Menu size={22} />
        </button>

        {/* Search */}
        <div className="relative hidden md:block">
          <Search
            size={18}
            className="absolute left-4 top-3 text-slate-400"
          />

          <input
            type="text"
            placeholder="Search..."
            className="w-56 lg:w-80 rounded-xl border border-slate-700 bg-slate-900 py-3 pl-11 pr-4 outline-none focus:border-cyan-500"
          />
        </div>

      </div>

      {/* Right */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-5">

        {/* Company Badge */}
        <div className="hidden md:flex items-center gap-2 rounded-xl bg-slate-900 px-3 lg:px-4 py-2">

          <Building2
            size={18}
            className="text-cyan-400"
          />

          <span className="text-sm">
            Companies
          </span>

          <span className="rounded-full bg-cyan-600 px-2 py-0.5 text-xs">
            0
          </span>

        </div>

        {/* Notification */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative rounded-xl bg-slate-900 p-2.5 sm:p-3 transition hover:bg-slate-800"
        >
          <Bell size={20} />

          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Profile */}
        <div className="flex items-center gap-2 sm:gap-3">

          <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-base sm:text-lg font-bold">
            SA
          </div>

          <div className="hidden md:block">
            <h4 className="font-semibold">
              Super Admin
            </h4>

            <p className="text-xs text-slate-400">
              System Owner
            </p>
          </div>

        </div>

      </div>

    </header>
  );
}