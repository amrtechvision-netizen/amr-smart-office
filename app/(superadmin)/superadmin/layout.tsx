import AuthGuard from "@/components/auth/AuthGuard";
import RoleGuard from "@/components/auth/RoleGuard";
import AppLayout from "@/components/layout/AppLayout";

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>

      <RoleGuard allowedRoles={["superadmin"]}>

        <AppLayout>

          {children}

        </AppLayout>

      </RoleGuard>

    </AuthGuard>
  );
}