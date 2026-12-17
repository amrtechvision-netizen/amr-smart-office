"use client";

import {
  Settings as SettingsIcon,
  ShieldCheck,
  Building2,
  Users,
  Bell,
  Lock,
  ChevronRight,
  Construction,
} from "lucide-react";

const settingItems = [
  {
    title: "Company Management",
    description: "Manage registered companies and company information.",
    icon: Building2,
  },
  {
    title: "User Management",
    description: "Manage Super Admin and administrator accounts.",
    icon: Users,
  },
  {
    title: "Security Settings",
    description: "Manage application security and access controls.",
    icon: ShieldCheck,
  },
  {
    title: "Notifications",
    description: "Manage system notifications and alerts.",
    icon: Bell,
  },
  {
    title: "Access Permissions",
    description: "Control user roles and module permissions.",
    icon: Lock,
  },
];

export default function Settings() {
  return (
    <div className="min-h-screen bg-slate-950 p-4 text-white md:p-8">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-500/10 p-3">
            <SettingsIcon size={28} className="text-cyan-400" />
          </div>

          <div>
            <h1 className="text-2xl font-bold md:text-3xl">
              System Settings
            </h1>

            <p className="mt-1 text-sm text-slate-400">
              Manage your AMR Smart Office application.
            </p>
          </div>
        </div>
      </div>

      {/* Information Card */}
      <div className="mb-8 rounded-2xl border border-cyan-500/20 bg-gradient-to-r from-slate-900 to-cyan-950/30 p-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <div>
            <h2 className="text-xl font-semibold">
              Super Admin Control Panel
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              Manage global application settings and administration.
            </p>
          </div>

          <ShieldCheck
            size={45}
            className="text-cyan-400"
          />

        </div>
      </div>

      {/* Settings Cards */}
      <div className="mb-5">
        <h2 className="text-xl font-semibold">
          General Settings
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Application configuration and management.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

        {settingItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-6 transition hover:border-cyan-500/50"
            >
              <div className="mb-5 flex items-center justify-between">

                <div className="rounded-xl bg-cyan-500/10 p-3">
                  <Icon
                    size={25}
                    className="text-cyan-400"
                  />
                </div>

                <ChevronRight
                  size={20}
                  className="text-slate-500"
                />

              </div>

              <h3 className="text-lg font-semibold">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-400">
                {item.description}
              </p>

              <div className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-medium text-amber-400">
                <Construction size={14} />
                Coming Soon
              </div>

            </div>
          );
        })}

      </div>

      {/* Footer */}
      <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-4 text-center">

        <p className="text-sm text-slate-400">
          AMR Smart Office – Super Admin Settings
        </p>

      </div>

    </div>
  );
}