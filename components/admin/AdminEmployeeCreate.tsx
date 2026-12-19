"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  createUserWithEmailAndPassword,
  deleteUser,
  signOut,
} from "firebase/auth";

import { employeeAuth } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

import {
  createEmployee,
  generateEmployeeId,
} from "@/services/employeeService";

type FormData = {
  employeeId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  uan: string;
  gender: string;
  dob: string;
  department: string;
  designation: string;
  joiningDate: string;
  employmentType: string;
  address: string;
  password: string;
  confirmPassword: string;
  status: string;
  reports: boolean;
};

export default function AdminEmployeeCreate() {
  const router = useRouter();

  const { employee: admin, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [formData, setFormData] = useState<FormData>({
    employeeId: "",
    firstName: "",
    lastName: "",
    fullName: "",
    email: "",
    phone: "",
    uan: "",
    gender: "",
    dob: "",
    department: "",
    designation: "",
    joiningDate: "",
    employmentType: "",
    address: "",
    password: "",
    confirmPassword: "",
    status: "Active",
    reports: false,
  });

  useEffect(() => {
    if (authLoading) return;

    if (!admin?.companyId) {
      setLoading(false);
      toast.error("Company information not found");
      return;
    }

    loadEmployeeId(admin.companyId);
  }, [admin, authLoading]);

  async function loadEmployeeId(companyId: string) {
    try {
      setLoading(true);

      const employeeId = await generateEmployeeId(
        companyId,
        "employee"
      );

      setFormData((prev) => ({
        ...prev,
        employeeId,
      }));
    } catch (error) {
      console.error("Failed to generate employee ID:", error);
      toast.error("Failed to generate Employee ID");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: name === "uan"
          ? value.replace(/\D/g, "").slice(0, 12)
          : value,
      };

      if (name === "firstName" || name === "lastName") {
        updated.fullName =
          `${updated.firstName} ${updated.lastName}`.trim();
      }

      return updated;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!admin?.companyId) {
      toast.error("Company information not found");
      return;
    }

    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const uan = formData.uan.trim();
    const department = formData.department.trim();
    const designation = formData.designation.trim();
    const joiningDate = formData.joiningDate;
    const password = formData.password;
    const confirmPassword = formData.confirmPassword;

    if (!firstName) {
      toast.error("Please enter first name");
      return;
    }

    if (!lastName) {
      toast.error("Please enter last name");
      return;
    }

    if (!email) {
      toast.error("Please enter email");
      return;
    }

    if (!phone) {
      toast.error("Please enter phone number");
      return;
    }

    if (uan && !/^\d{12}$/.test(uan)) {
      toast.error("UAN Number must be exactly 12 digits");
      return;
    }

    if (!formData.gender) {
      toast.error("Please select gender");
      return;
    }

    if (!formData.dob) {
      toast.error("Please select date of birth");
      return;
    }

    if (!department) {
      toast.error("Please enter department");
      return;
    }

    if (!designation) {
      toast.error("Please enter designation");
      return;
    }

    if (!joiningDate) {
      toast.error("Please select joining date");
      return;
    }

    if (!formData.employmentType) {
      toast.error("Please select employment type");
      return;
    }

    if (!formData.address.trim()) {
      toast.error("Please enter address");
      return;
    }

    if (!password) {
      toast.error("Please enter password");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    let createdAuthUser:
      | import("firebase/auth").User
      | null = null;

    try {
      setSaving(true);

      // Create Firebase Authentication account using secondary auth.
      const credential = await createUserWithEmailAndPassword(
        employeeAuth,
        email,
        password
      );

      createdAuthUser = credential.user;

      const fullName = `${firstName} ${lastName}`.trim();

      // Create employee Firestore record.
      await createEmployee({
        employeeId: formData.employeeId,
        uid: createdAuthUser.uid,

        firstName,
        lastName,
        fullName,

        email,
        phone,
        uan,

        gender: formData.gender,
        dob: formData.dob,

        department,
        designation,
        joiningDate,
        employmentType: formData.employmentType,
        address: formData.address.trim(),

        status: formData.status,

        permissions: {
          reports: formData.reports,
        },

        companyId: admin.companyId,
        role: "employee",
      } as any);

      toast.success("Employee account created successfully");

      // Sign out only secondary auth.
      await signOut(employeeAuth);

      router.push("/admin/employees");
      router.refresh();
    } catch (error: any) {
      console.error("Failed to create employee:", error);

      // Cleanup Auth account if Firestore creation failed.
      if (createdAuthUser) {
        try {
          await deleteUser(createdAuthUser);
        } catch (deleteError) {
          console.error(
            "Failed to cleanup Auth user:",
            deleteError
          );
        }
      }

      try {
        await signOut(employeeAuth);
      } catch {
        // Ignore secondary auth sign-out error.
      }

      if (error?.code === "auth/email-already-in-use") {
        toast.error("This email is already registered");
        return;
      }

      if (error?.code === "auth/invalid-email") {
        toast.error("Invalid email address");
        return;
      }

      if (error?.code === "auth/weak-password") {
        toast.error("Password is too weak");
        return;
      }

      toast.error(
        error?.message || "Failed to create employee"
      );
    } finally {
      setSaving(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="p-6 text-slate-300">
        Preparing employee form...
      </div>
    );
  }

  if (!admin?.companyId) {
    return (
      <div className="p-6 text-white">
        <h1 className="text-xl font-semibold">
          Company information not found.
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          Please contact your administrator.
        </p>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500";

  const labelClass =
    "mb-2 block text-sm font-medium text-slate-200";

  return (
    <div className="space-y-6">
      {/* Header */}

      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/employees")}
          className="mb-4 text-sm text-cyan-400 hover:text-cyan-300"
        >
          ← Back to Employees
        </button>

        <h1 className="text-3xl font-bold text-white">
          Add Employee
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Create a new employee account for your company
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900 p-6"
      >
        <div className="grid gap-5 md:grid-cols-2">
          {/* Employee ID */}

          <div>
            <label className={labelClass}>Employee ID</label>

            <input
              value={formData.employeeId}
              readOnly
              className={`${inputClass} text-slate-400`}
            />

            <p className="mt-1 text-xs text-slate-500">
              Generated automatically.
            </p>
          </div>

          {/* Company ID */}

          <div>
            <label className={labelClass}>Company ID</label>

            <input
              value={admin.companyId}
              readOnly
              className={`${inputClass} text-slate-400`}
            />

            <p className="mt-1 text-xs text-slate-500">
              Assigned automatically from your company.
            </p>
          </div>

          {/* First Name */}

          <div>
            <label className={labelClass}>First Name</label>

            <input
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="Enter first name"
              className={inputClass}
            />
          </div>

          {/* Last Name */}

          <div>
            <label className={labelClass}>Last Name</label>

            <input
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Enter last name"
              className={inputClass}
            />
          </div>

          {/* Full Name */}

          <div>
            <label className={labelClass}>Full Name</label>

            <input
              value={formData.fullName}
              readOnly
              placeholder="Automatically generated"
              className={`${inputClass} text-slate-400`}
            />
          </div>

          {/* Login Email */}

          <div>
            <label className={labelClass}>Login Email</label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="employee@example.com"
              autoComplete="off"
              className={inputClass}
            />
          </div>

          {/* Phone */}

          <div>
            <label className={labelClass}>Phone</label>

            <input
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Enter phone number"
              className={inputClass}
            />
          </div>

          {/* UAN */}

          <div>
            <label className={labelClass}>UAN Number</label>

            <input
              name="uan"
              value={formData.uan}
              onChange={handleChange}
              placeholder="Enter 12-digit UAN number"
              inputMode="numeric"
              maxLength={12}
              className={inputClass}
            />

            <p className="mt-1 text-xs text-slate-500">
              Optional. Enter the employee's 12-digit UAN.
            </p>
          </div>

          {/* Gender */}

          <div>
            <label className={labelClass}>Gender</label>

            <select
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Date of Birth */}

          <div>
            <label className={labelClass}>Date of Birth</label>

            <input
              type="date"
              name="dob"
              value={formData.dob}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          {/* Department */}

          <div>
            <label className={labelClass}>Department</label>

            <input
              name="department"
              value={formData.department}
              onChange={handleChange}
              placeholder="e.g. HR, IT, Sales"
              className={inputClass}
            />
          </div>

          {/* Designation */}

          <div>
            <label className={labelClass}>Designation</label>

            <input
              name="designation"
              value={formData.designation}
              onChange={handleChange}
              placeholder="e.g. Manager, Developer"
              className={inputClass}
            />
          </div>

          {/* Joining Date */}

          <div>
            <label className={labelClass}>Joining Date</label>

            <input
              type="date"
              name="joiningDate"
              value={formData.joiningDate}
              onChange={handleChange}
              className={inputClass}
            />

            <p className="mt-1 text-xs text-slate-500">
              Employee attendance will start from this date.
            </p>
          </div>

          {/* Employment Type */}

          <div>
            <label className={labelClass}>Employment Type</label>

            <select
              name="employmentType"
              value={formData.employmentType}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">Select Employment Type</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
              <option value="Intern">Intern</option>
              <option value="Temporary">Temporary</option>
            </select>
          </div>

          {/* Employee Status */}

          <div>
            <label className={labelClass}>Employee Status</label>

            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          {/* Address */}

          <div className="md:col-span-2">
            <label className={labelClass}>Address</label>

            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={3}
              placeholder="Enter complete address"
              className={inputClass}
            />
          </div>

          {/* Password */}

          <div>
            <label className={labelClass}>Password</label>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter password"
                autoComplete="new-password"
                className={`${inputClass} pr-20`}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-cyan-400"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Minimum 6 characters.
            </p>
          </div>

          {/* Confirm Password */}

          <div>
            <label className={labelClass}>Confirm Password</label>

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                autoComplete="new-password"
                className={`${inputClass} pr-20`}
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword((prev) => !prev)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-cyan-400"
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        </div>

        {/* Reports Access */}

        <div className="mt-6 rounded-xl border border-slate-700 bg-slate-950 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">
                Reports Access
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Allow this employee to access reports.
              </p>
            </div>

            <input
              type="checkbox"
              checked={formData.reports}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  reports: e.target.checked,
                }))
              }
              className="h-5 w-5 accent-cyan-500"
            />
          </label>
        </div>

        {/* Company Information */}

        <div className="mt-6 rounded-xl border border-cyan-900 bg-cyan-950/30 p-4">
          <p className="text-sm font-semibold text-cyan-300">
            Company Assignment
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            This employee will automatically belong to your company.
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Employee role will automatically be set to employee.
          </p>
        </div>

        {/* Login Information */}

        <div className="mt-4 rounded-xl border border-yellow-900 bg-yellow-950/20 p-4">
          <p className="text-sm font-semibold text-yellow-300">
            Employee Login
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            The email and password entered above will be used by
            the employee to log in to the HRMS.
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Password is securely managed by Firebase Authentication
            and is not stored in the employee document.
          </p>
        </div>

        {/* Buttons */}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={saving || !formData.employeeId}
            className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Creating Employee..." : "Create Employee"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/admin/employees")}
            disabled={saving}
            className="rounded-xl border border-slate-700 px-6 py-3 font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}