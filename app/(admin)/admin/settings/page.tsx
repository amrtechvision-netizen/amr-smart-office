import ShiftManagement from "@/components/admin/settings/ShiftManagement";
import AttendanceSettings from "@/components/admin/settings/AttendanceSettings";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-8">
      <ShiftManagement />

      <AttendanceSettings />
    </div>
  );
}