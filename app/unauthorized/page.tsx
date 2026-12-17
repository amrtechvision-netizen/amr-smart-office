"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Clock, AlertTriangle, LogOut } from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { logout } from "@/services/authService";

export default function Unauthorized() {
  const router = useRouter();

  const {
    user,
    employee,
    loading,
    deviceStatus,
  } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      router.replace("/login");
      return;
    }

    if (employee?.role === "admin") {
      router.replace("/admin/dashboard");
      return;
    }

    if (employee?.role === "superadmin") {
      router.replace("/superadmin/dashboard");
      return;
    }

    if (
      employee?.role === "employee" &&
      (deviceStatus === "registered" ||
        deviceStatus === "authorized")
    ) {
      router.replace("/employee/dashboard");
    }
  }, [user, employee, loading, deviceStatus, router]);

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
        Checking device authorization...
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">

      <div className="w-full max-w-lg rounded-3xl border border-slate-700 bg-slate-900 p-8 text-center shadow-2xl">

        {deviceStatus === "pending" ? (
          <>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/10">
              <Clock size={42} className="text-amber-400" />
            </div>

            <h1 className="mt-6 text-2xl font-bold text-amber-400">
              Device Approval Pending
            </h1>

            <p className="mt-4 leading-7 text-slate-300">
              Your device change request has been submitted
              successfully.
            </p>

            <p className="mt-2 leading-7 text-slate-400">
              Please contact your Company Admin and wait
              for approval. You can access your Employee
              Dashboard after approval.
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-500/10">
              <AlertTriangle size={42} className="text-red-400" />
            </div>

            <h1 className="mt-6 text-2xl font-bold text-red-400">
              Device Verification Failed
            </h1>

            <p className="mt-4 leading-7 text-slate-300">
              We could not verify this device.
            </p>

            <p className="mt-2 leading-7 text-slate-400">
              Please try again or contact your Company Admin.
            </p>
          </>
        )}

        <div className="mt-8 rounded-xl bg-slate-800 p-4 text-sm text-slate-400">
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck size={18} />
            AMR Smart Office Device Security
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-700 py-3 font-semibold transition hover:bg-slate-600"
        >
          <LogOut size={18} />
          Logout
        </button>

      </div>
    </main>
  );
}