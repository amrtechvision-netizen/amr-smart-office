import AuthGuard from "@/components/auth/AuthGuard";
import RoleGuard from "@/components/auth/RoleGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["admin"]}>
        <div className="min-h-screen bg-slate-950 text-white">
          <AdminSidebar />

          <main className="min-h-screen pb-24 md:ml-72 md:p-8 p-4">
            {children}
          </main>
        </div>
      </RoleGuard>
    </AuthGuard>
  );
}