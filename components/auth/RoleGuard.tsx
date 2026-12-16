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
  } = useAuth();

  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    if (!employee) {
      router.replace("/login");
      return;
    }

    if (
      !allowedRoles.includes(
        employee.role
      )
    ) {
      router.replace("/unauthorized");
    }
  }, [
    employee,
    loading,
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

  if (
    !allowedRoles.includes(
      employee.role
    )
  ) {
    return null;
  }

  return <>{children}</>;
}