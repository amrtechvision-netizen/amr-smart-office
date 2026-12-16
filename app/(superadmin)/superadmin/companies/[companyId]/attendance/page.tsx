"use client";

import { useParams } from "next/navigation";
import AdminAttendance from "@/components/admin/attendance/AdminAttendance";

export default function SuperAdminCompanyAttendancePage() {
  const params = useParams();

  const companyId =
    typeof params.companyId === "string"
      ? params.companyId
      : "";

  return (
    <AdminAttendance
      companyId={companyId}
      isSuperAdmin={true}
    />
  );
}