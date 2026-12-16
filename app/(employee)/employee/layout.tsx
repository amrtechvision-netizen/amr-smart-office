import AuthGuard from "@/components/auth/AuthGuard";
import RoleGuard from "@/components/auth/RoleGuard";
import EmployeeSidebar from "@/components/employee/EmployeeSidebar";

export default function EmployeeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["employee"]}>
        <div className="min-h-screen bg-slate-950 text-white">
          <EmployeeSidebar />

          <main className="min-h-screen pb-24 md:ml-72 md:p-8 p-4">
            {children}
          </main>
        </div>
      </RoleGuard>
    </AuthGuard>
  );
}