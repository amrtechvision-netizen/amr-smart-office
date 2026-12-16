"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

export default function RedirectHandler() {
  const { user, employee, loading } = useAuth();

  const router = useRouter();

  const pathname = usePathname();

  useEffect(() => {
  if (loading) return;

  if (!user || !employee) return;

  // Login page par automatic redirect mat karo
  if (pathname === "/login") {
    return;
  }

  // Already inside dashboard
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/employee") ||
    pathname.startsWith("/superadmin")
  ) {
    return;
  }

  switch (employee.role) {
    case "superadmin":
      router.replace("/superadmin/dashboard");
      break;

    case "admin":
      router.replace("/admin/dashboard");
      break;

    case "employee":
      router.replace("/employee/dashboard");
      break;

    default:
      router.replace("/login");
  }
}, [
  user,
  employee,
  loading,
  pathname,
  router,
]);

  return null;
}