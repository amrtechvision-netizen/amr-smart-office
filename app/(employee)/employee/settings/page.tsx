"use client";

import { getEmployeePushToken } from "@/lib/pushNotifications";
import { saveEmployeeFcmToken } from "@/services/employeeService";
import { useState } from "react";
import {
  UserCircle,
  Mail,
  Phone,
  ShieldCheck,
  LockKeyhole,
  Eye,
  EyeOff,
  Save,
  Building2,
  Briefcase,
  Bell,
} from "lucide-react";

import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";

import { auth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

export default function EmployeeSettingsPage() {
  const { employee, loading } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);
const [notificationSuccess, setNotificationSuccess] = useState("");
const [notificationError, setNotificationError] = useState("");

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handlePasswordChange(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSuccess("");
    setError("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please fill all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
      return;
    }

    const currentUser = auth.currentUser;

    if (!currentUser || !currentUser.email) {
      setError("Your login session is not available. Please login again.");
      return;
    }

    try {
      setSaving(true);

      const credential = EmailAuthProvider.credential(
        currentUser.email,
        currentPassword
      );

      await reauthenticateWithCredential(
        currentUser,
        credential
      );

      await updatePassword(currentUser, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setSuccess("Your password has been changed successfully.");
    } catch (err: any) {
      console.error("Password change error:", err);

      if (
        err?.code === "auth/wrong-password" ||
        err?.code === "auth/invalid-credential"
      ) {
        setError("Current password is incorrect.");
      } else if (err?.code === "auth/weak-password") {
        setError("Please choose a stronger password.");
      } else if (err?.code === "auth/requires-recent-login") {
        setError("Please logout and login again before changing password.");
      } else {
        setError(err?.message || "Unable to change password.");
      }
    } finally {
      setSaving(false);
    }
  }
  async function handleEnableNotifications() {
  setNotificationSuccess("");
  setNotificationError("");

  const currentUser = auth.currentUser;

  if (!currentUser || !employee) {
    setNotificationError(
      "Your login session is not available. Please login again."
    );
    return;
  }

  try {
    setNotificationLoading(true);

    const token = await getEmployeePushToken();

    if (!token) {
      setNotificationError(
        "Unable to enable notifications. Please allow notification permission and try again."
      );
      return;
    }

    await saveEmployeeFcmToken(
      currentUser.uid,
      token
    );

    setNotificationSuccess(
      "Mobile notifications have been enabled successfully."
    );
  } catch (err: any) {
    console.error("Notification registration error:", err);

    setNotificationError(
      err?.message || "Unable to enable notifications."
    );
  } finally {
    setNotificationLoading(false);
  }
}

  if (loading) {
    return (
      <div className="p-8 text-slate-400">
        Loading settings...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-white">
        Employee information not found.
      </div>
    );
  }

  const employeeName =
    employee.fullName ||
    `${employee.firstName || ""} ${employee.lastName || ""}`.trim();

  return (
    <div className="min-h-screen space-y-6 bg-slate-950 p-4 text-white md:p-8">

      {/* Header */}

      <div>
        <h1 className="text-3xl font-bold">Settings</h1>

        <p className="mt-2 text-sm text-slate-400">
          Manage your account information and security.
        </p>
      </div>

      {/* Account Information */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <div className="mb-6 flex items-center gap-3">
          <UserCircle className="text-cyan-400" size={26} />

          <div>
            <h2 className="text-xl font-bold">Account Information</h2>
            <p className="text-sm text-slate-400">
              Your registered employee details
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {[
            {
              label: "Full Name",
              value: employeeName,
              icon: UserCircle,
            },
            {
              label: "Email",
              value: employee.email,
              icon: Mail,
            },
            {
              label: "Phone",
              value: employee.phone,
              icon: Phone,
            },
            {
              label: "Employee ID",
              value: employee.employeeId,
              icon: Briefcase,
            },
            {
              label: "Department",
              value: employee.department,
              icon: Building2,
            },
            {
              label: "Designation",
              value: employee.designation,
              icon: Briefcase,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl bg-slate-800/70 p-4"
              >
                <div className="flex items-center gap-2 text-cyan-400">
                  <Icon size={18} />
                  <span className="text-xs text-slate-400">
                    {item.label}
                  </span>
                </div>

                <p className="mt-3 break-words font-medium">
                  {item.value || "-"}
                </p>
              </div>
            );
          })}

        </div>

        <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
          <ShieldCheck className="mt-0.5 shrink-0 text-blue-400" />

          <p className="text-sm text-blue-200">
            Employee profile details are managed by your Company Admin.
            Contact your Admin if any information needs correction.
          </p>
        </div>

      </div>

      {/* Password Security */}

      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

        <div className="mb-6 flex items-center gap-3">
          <LockKeyhole className="text-cyan-400" size={26} />

          <div>
            <h2 className="text-xl font-bold">Change Password</h2>

            <p className="text-sm text-slate-400">
              Update your account login password.
            </p>
          </div>
        </div>

        <form
          onSubmit={handlePasswordChange}
          className="max-w-xl space-y-5"
        >

          {/* Current Password */}

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Current Password
            </label>

            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 pr-12 outline-none focus:border-cyan-500"
                placeholder="Enter current password"
              />

              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                aria-label="Toggle current password visibility"
              >
                {showCurrent ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {/* New Password */}

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              New Password
            </label>

            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 pr-12 outline-none focus:border-cyan-500"
                placeholder="Enter new password"
              />

              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                aria-label="Toggle new password visibility"
              >
                {showNew ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              Minimum 8 characters.
            </p>
          </div>

          {/* Confirm Password */}

          <div>
            <label className="mb-2 block text-sm text-slate-300">
              Confirm New Password
            </label>

            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 pr-12 outline-none focus:border-cyan-500"
                placeholder="Confirm new password"
              />

              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                aria-label="Toggle confirm password visibility"
              >
                {showConfirm ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={18} />
            {saving ? "Updating Password..." : "Update Password"}
          </button>

        </form>

{/* Mobile Notifications */}

<div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

  <div className="mb-5 flex items-center gap-3">
    <Bell className="text-cyan-400" size={26} />

    <div>
      <h2 className="text-xl font-bold">
        Mobile Notifications
      </h2>

      <p className="text-sm text-slate-400">
        Receive automatic Punch In and Punch Out reminders.
      </p>
    </div>
  </div>

  <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/10 p-4">
    <p className="text-sm leading-6 text-cyan-100">
      Enable notifications to receive reminders when your
      assigned shift starts and ends. Please allow
      notifications when your browser asks for permission.
    </p>
  </div>

  {notificationError && (
    <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
      {notificationError}
    </div>
  )}

  {notificationSuccess && (
    <div className="mt-4 rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
      {notificationSuccess}
    </div>
  )}

  <button
    type="button"
    onClick={handleEnableNotifications}
    disabled={notificationLoading}
    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
  >
    <Bell size={18} />

    {notificationLoading
      ? "Enabling Notifications..."
      : "Enable Mobile Notifications"}
  </button>

</div>
      </div>

    </div>
  );
}