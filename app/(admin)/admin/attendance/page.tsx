import AdminAttendance from "@/components/admin/attendance/AdminAttendance";
import AllEmployeesMonthlyAttendance from "@/components/admin/attendance/AllEmployeesMonthlyAttendance";

export default function AdminAttendancePage() {
  return (
    <div className="space-y-8">

      {/* Employee-wise Attendance */}

      <AdminAttendance />

      {/* All Employees Monthly Report */}

      <AllEmployeesMonthlyAttendance />

    </div>
  );
}