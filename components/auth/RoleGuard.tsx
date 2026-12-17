"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

interface Props {
  children: ReactNode;
  allowedRoles: string[];
}

export default function RoleGuard({
  children,
  allowedRoles,
}: Props) {
  const {
    employee,
    loading,
    deviceStatus,
  } = useAuth();

  const router = useRouter();

  const isEmployee = employee?.role === "employee";

  const isDeviceAuthorized =
    deviceStatus === "registered" ||
    deviceStatus === "authorized";

  useEffect(() => {
    if (loading) return;

    if (!employee) {
      router.replace("/login");
      return;
    }

    if (!allowedRoles.includes(employee.role)) {
      router.replace("/unauthorized");
      return;
    }

    // Device verification applies only to Employees.
    if (
      isEmployee &&
      deviceStatus === "checking"
    ) {
      return;
    }

    if (
      isEmployee &&
      !isDeviceAuthorized
    ) {
      router.replace("/unauthorized");
    }
  }, [
    employee,
    loading,
    deviceStatus,
    isEmployee,
    isDeviceAuthorized,
    allowedRoles,
    router,
  ]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        Loading...
      </div>
    );
  }

  if (!employee) return null;

  if (!allowedRoles.includes(employee.role)) {
    return null;
  }

  // Block Employee pages until device verification completes.
  if (
    isEmployee &&
    deviceStatus === "checking"
  ) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-white">
        Verifying Device...
      </div>
    );
  }

  // Pending or failed device verification cannot access Employee pages.
  if (
    isEmployee &&
    !isDeviceAuthorized
  ) {
    return null;
  }

  return <>{children}</>;
}