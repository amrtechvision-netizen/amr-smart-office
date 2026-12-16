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
  department: string;
  designation: string;
  joiningDate: string;
  password: string;
  confirmPassword: string;
  status: string;
};

export default function AdminEmployeeCreate() {
  const router = useRouter();

  const { employee: admin, loading: authLoading } =
    useAuth();

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [showPassword, setShowPassword] =
    useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [formData, setFormData] =
    useState<FormData>({
      employeeId: "",
      firstName: "",
      lastName: "",
      fullName: "",
      email: "",
      phone: "",
      uan: "",
      department: "",
      designation: "",
      joiningDate: "",
      password: "",
      confirmPassword: "",
      status: "Active",
    });

  useEffect(() => {
    if (authLoading) return;

    if (!admin?.companyId) {
      setLoading(false);

      toast.error(
        "Company information not found"
      );

      return;
    }

    loadEmployeeId(admin.companyId);
  }, [admin, authLoading]);

  async function loadEmployeeId(
    companyId: string
  ) {
    try {
      setLoading(true);

      const employeeId =
        await generateEmployeeId(
          companyId,
          "employee"
        );

      setFormData((prev) => ({
        ...prev,
        employeeId,
      }));
    } catch (error) {
      console.error(
        "Failed to generate employee ID:",
        error
      );

      toast.error(
        "Failed to generate Employee ID"
      );
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement
    >
  ) {
    const { name, value } = e.target;

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: value,
      };

      if (
        name === "firstName" ||
        name === "lastName"
      ) {
        const firstName =
          name === "firstName"
            ? value
            : prev.firstName;

        const lastName =
          name === "lastName"
            ? value
            : prev.lastName;

        updated.fullName =
          `${firstName} ${lastName}`.trim();
      }

      return updated;
    });
  }

  async function handleSubmit(
    e: React.FormEvent
  ) {
    e.preventDefault();

    if (!admin?.companyId) {
      toast.error(
        "Company information not found"
      );
      return;
    }

    const firstName =
      formData.firstName.trim();

    const lastName =
      formData.lastName.trim();

    const email =
      formData.email.trim();

    const phone =
      formData.phone.trim();
      const uan =
  formData.uan.trim();

    const department =
      formData.department.trim();

    const designation =
      formData.designation.trim();

    const joiningDate =
      formData.joiningDate;

    const password =
      formData.password;

    const confirmPassword =
      formData.confirmPassword;

    /*
     * Basic validation
     */

    if (!firstName) {
      toast.error(
        "Please enter first name"
      );
      return;
    }

    if (!lastName) {
      toast.error(
        "Please enter last name"
      );
      return;
    }

    if (!email) {
      toast.error(
        "Please enter email"
      );
      return;
    }

    if (!phone) {
      toast.error(
        "Please enter phone number"
      );
      return;
    }
    if (uan && !/^\d{12}$/.test(uan)) {
  toast.error(
    "UAN Number must be exactly 12 digits"
  );
  return;
}

    if (!department) {
      toast.error(
        "Please enter department"
      );
      return;
    }

    if (!designation) {
      toast.error(
        "Please enter designation"
      );
      return;
    }

    /*
     * Joining Date validation
     */

    if (!joiningDate) {
      toast.error(
        "Please select joining date"
      );
      return;
    }

    /*
     * Password validation
     */

    if (!password) {
      toast.error(
        "Please enter password"
      );
      return;
    }

    if (password.length < 6) {
      toast.error(
        "Password must be at least 6 characters"
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error(
        "Passwords do not match"
      );
      return;
    }

    let createdAuthUser:
      | import("firebase/auth").User
      | null = null;

    try {
      setSaving(true);

      /*
       * =================================================
       * Create Firebase Authentication Account
       * =================================================
       *
       * Secondary auth is used so the Company Admin
       * remains logged in.
       */

      const credential =
        await createUserWithEmailAndPassword(
          employeeAuth,
          email,
          password
        );

      createdAuthUser =
        credential.user;

      /*
       * =================================================
       * Create Employee Firestore Record
       * =================================================
       */

      const fullName =
        `${firstName} ${lastName}`.trim();

      await createEmployee({
        employeeId:
          formData.employeeId,

        uid:
          createdAuthUser.uid,

        firstName,

        lastName,

        fullName,

        email,

        phone,
        uan,

        department,

        designation,

        joiningDate,

        status:
          formData.status,

        companyId:
          admin.companyId,

        role:
          "employee",
      } as any);

      /*
       * Employee successfully created.
       */

      toast.success(
        "Employee account created successfully"
      );

      /*
       * Sign out secondary Auth.
       *
       * This does NOT log out the Company Admin.
       */

      await signOut(employeeAuth);

      router.push(
        "/admin/employees"
      );

      router.refresh();
    } catch (error: any) {
      console.error(
        "Failed to create employee:",
        error
      );

      /*
       * If Firebase Auth user was created
       * but Firestore creation failed,
       * remove the newly created Auth user.
       */

      if (createdAuthUser) {
        try {
          await deleteUser(
            createdAuthUser
          );
        } catch (deleteError) {
          console.error(
            "Failed to cleanup Auth user:",
            deleteError
          );
        }
      }

      /*
       * Always sign out secondary Auth.
       */

      try {
        await signOut(
          employeeAuth
        );
      } catch {
        // Ignore secondary auth sign-out error
      }

      if (
        error?.code ===
        "auth/email-already-in-use"
      ) {
        toast.error(
          "This email is already registered"
        );

        return;
      }

      if (
        error?.code ===
        "auth/invalid-email"
      ) {
        toast.error(
          "Invalid email address"
        );

        return;
      }

      if (
        error?.code ===
        "auth/weak-password"
      ) {
        toast.error(
          "Password is too weak"
        );

        return;
      }

      toast.error(
        error?.message ||
          "Failed to create employee"
      );
    } finally {
      setSaving(false);
    }
  }

  if (
    authLoading ||
    loading
  ) {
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

  return (
    <div className="space-y-6">
      {/* Header */}

      <div>
        <button
          type="button"
          onClick={() =>
            router.push(
              "/admin/employees"
            )
          }
          className="mb-4 text-sm text-cyan-400 hover:text-cyan-300"
        >
          ← Back to Employees
        </button>

        <h1 className="text-3xl font-bold text-white">
          Add Employee
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Create a new employee account
          for your company
        </p>
      </div>

      {/* Form */}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900 p-6"
      >
        <div className="grid gap-5 md:grid-cols-2">

          {/* Employee ID */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Employee ID
            </label>

            <input
              type="text"
              value={
                formData.employeeId
              }
              readOnly
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-slate-400 outline-none"
            />

            <p className="mt-1 text-xs text-slate-500">
              Generated automatically.
            </p>
          </div>

          {/* Status */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Status
            </label>

            <select
              name="status"
              value={
                formData.status
              }
              onChange={
                handleChange
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            >
              <option value="Active">
                Active
              </option>

              <option value="Inactive">
                Inactive
              </option>
            </select>
          </div>

          {/* First Name */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              First Name
            </label>

            <input
              type="text"
              name="firstName"
              value={
                formData.firstName
              }
              onChange={
                handleChange
              }
              placeholder="Enter first name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />
          </div>

          {/* Last Name */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Last Name
            </label>

            <input
              type="text"
              name="lastName"
              value={
                formData.lastName
              }
              onChange={
                handleChange
              }
              placeholder="Enter last name"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />
          </div>

          {/* Email */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Login Email
            </label>

            <input
              type="email"
              name="email"
              value={
                formData.email
              }
              onChange={
                handleChange
              }
              placeholder="employee@example.com"
              autoComplete="off"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />

            <p className="mt-1 text-xs text-slate-500">
              Employee will use this email
              to log in.
            </p>
          </div>

          {/* Phone */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Phone
            </label>

            <input
              type="tel"
              name="phone"
              value={
                formData.phone
              }
              onChange={
                handleChange
              }
              placeholder="Enter phone number"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />
          </div>
          {/* UAN Number */}

<div>
  <label className="mb-2 block text-sm font-medium text-slate-200">
    UAN Number
  </label>

  <input
    type="text"
    name="uan"
    value={formData.uan}
    onChange={handleChange}
    placeholder="Enter 12-digit UAN number"
    inputMode="numeric"
    maxLength={12}
    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
  />

  <p className="mt-1 text-xs text-slate-500">
    Optional. Enter the employee's 12-digit UAN.
  </p>
</div>

          {/* Department */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Department
            </label>

            <input
              type="text"
              name="department"
              value={
                formData.department
              }
              onChange={
                handleChange
              }
              placeholder="e.g. HR, IT, Sales"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />
          </div>

          {/* Designation */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Designation
            </label>

            <input
              type="text"
              name="designation"
              value={
                formData.designation
              }
              onChange={
                handleChange
              }
              placeholder="e.g. Manager, Developer"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />
          </div>

          {/* Joining Date */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Joining Date
              <span className="ml-1 text-red-500">
                *
              </span>
            </label>

            <input
              type="date"
              name="joiningDate"
              value={
                formData.joiningDate
              }
              onChange={
                handleChange
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            />

            <p className="mt-1 text-xs text-slate-500">
              Employee attendance will start
              from this date.
            </p>
          </div>

          {/* Password */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Password
            </label>

            <div className="relative">
              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                name="password"
                value={
                  formData.password
                }
                onChange={
                  handleChange
                }
                placeholder="Enter password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 pr-20 text-white outline-none focus:border-cyan-500"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    (prev) => !prev
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-cyan-400 hover:text-cyan-300"
              >
                {showPassword
                  ? "Hide"
                  : "Show"}
              </button>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Minimum 6 characters.
            </p>
          </div>

          {/* Confirm Password */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-200">
              Confirm Password
            </label>

            <div className="relative">
              <input
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                name="confirmPassword"
                value={
                  formData.confirmPassword
                }
                onChange={
                  handleChange
                }
                placeholder="Confirm password"
                autoComplete="new-password"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 pr-20 text-white outline-none focus:border-cyan-500"
              />

              <button
                type="button"
                onClick={() =>
                  setShowConfirmPassword(
                    (prev) => !prev
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-cyan-400 hover:text-cyan-300"
              >
                {showConfirmPassword
                  ? "Hide"
                  : "Show"}
              </button>
            </div>
          </div>
        </div>

        {/* Company Information */}

        <div className="mt-6 rounded-xl border border-cyan-900 bg-cyan-950/30 p-4">
          <p className="text-sm font-semibold text-cyan-300">
            Company Assignment
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            This employee will automatically
            belong to your company.
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Employee role will automatically
            be set to employee.
          </p>
        </div>

        {/* Login Information */}

        <div className="mt-4 rounded-xl border border-yellow-900 bg-yellow-950/20 p-4">
          <p className="text-sm font-semibold text-yellow-300">
            Employee Login
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            The email and password entered above
            will be used by the employee to log
            in to the HRMS.
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-400">
            Password is securely managed by
            Firebase Authentication and is not
            stored in the employee document.
          </p>
        </div>

        {/* Buttons */}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">

          <button
            type="submit"
            disabled={
              saving ||
              !formData.employeeId
            }
            className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Creating Employee..."
              : "Create Employee"}
          </button>

          <button
            type="button"
            onClick={() =>
              router.push(
                "/admin/employees"
              )
            }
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