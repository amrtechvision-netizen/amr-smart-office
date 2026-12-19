"use client";

import { z } from "zod";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  createEmployee,
  getEmployeeById,
  updateEmployee,
  generateEmployeeId,
} from "@/services/employeeService";

import { getCompany } from "@/services/companyService";

import toast from "react-hot-toast";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  employeeSchema,
  EmployeeFormData,
} from "@/lib/validations/employeeSchema";

export default function EmployeeForm() {
  const params = useParams();
  const router = useRouter();

  const companyId =
    typeof params.companyId === "string"
      ? params.companyId
      : "";

  const employeeId =
    typeof params.employeeId === "string"
      ? params.employeeId
      : undefined;

  const [loading, setLoading] = useState(false);

  const [companyLoading, setCompanyLoading] = useState(true);

  const [actualCompanyId, setActualCompanyId] = useState("");

  const [actualEmployeeId, setActualEmployeeId] = useState("");

  const [reportsAccess, setReportsAccess] = useState(false);

  const [existingPermissions, setExistingPermissions] =
    useState<Record<string, boolean>>({});
    type EmployeeFormInput = z.input<typeof employeeSchema>;

 const {
  register,
  handleSubmit,
  reset,
  watch,
  formState: { errors },
} = useForm<EmployeeFormInput, any, EmployeeFormData>({
  resolver: zodResolver(employeeSchema),
  defaultValues: {
    firstName: "",
    lastName: "",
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
  },
});

  const firstName = watch("firstName");
  const lastName = watch("lastName");

  const fullName =
    `${firstName || ""} ${lastName || ""}`.trim();

  /*
  |--------------------------------------------------------------------------
  | Load Existing Employee
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!employeeId) return;

    loadEmployee();
  }, [employeeId]);

  async function loadEmployee() {
    try {
      if (!employeeId) return;

      const employee = await getEmployeeById(employeeId);

      if (!employee) {
        toast.error("Employee not found");
        return;
      }

      setActualEmployeeId(employee.employeeId || "");

      setExistingPermissions(employee.permissions || {});

      setReportsAccess(
        employee.permissions?.reports === true
      );

      reset({
        firstName: employee.firstName || "",
        lastName: employee.lastName || "",
        email: employee.email || "",
        phone: employee.phone || "",
        uan: employee.uan || "",
        gender: employee.gender || "",
        dob: employee.dob || "",
        department: employee.department || "",
        designation: employee.designation || "",
        joiningDate: employee.joiningDate || "",
        employmentType: employee.employmentType || "",
        address: employee.address || "",
        password: "",
        confirmPassword: "",
        status: employee.status || "Active",
        reports: employee.permissions?.reports === true,
      } as EmployeeFormData);
    } catch (error) {
      console.error("Failed to load employee:", error);
      toast.error("Failed to load employee");
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Load Company
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!companyId) {
      setCompanyLoading(false);
      return;
    }

    loadCompany();
  }, [companyId]);

  async function loadCompany() {
    try {
      setCompanyLoading(true);

      const company = await getCompany(companyId);

      if (!company) {
        throw new Error("Company not found");
      }

      if (!company.companyId) {
        throw new Error("Company ID is missing");
      }

      setActualCompanyId(
        company.companyId.trim().toUpperCase()
      );
    } catch (error) {
      console.error("Failed to load company:", error);
      toast.error("Failed to load company");
      setActualCompanyId("");
    } finally {
      setCompanyLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Submit
  |--------------------------------------------------------------------------
  */

  async function onSubmit(data: EmployeeFormData) {
    try {
      setLoading(true);

      if (!companyId) {
        throw new Error("Company document ID is missing");
      }

      if (!actualCompanyId) {
        throw new Error("Company ID is missing");
      }

      if (!employeeId && (!data.password || data.password.length < 6)) {
        throw new Error("Password must be at least 6 characters");
      }

      const employeeData = {
        ...data,
        fullName: `${data.firstName} ${data.lastName}`.trim(),
        uan: data.uan || "",
        status: data.status || "Active",
      };

      /*
      |--------------------------------------------------------------------------
      | EDIT MODE
      |--------------------------------------------------------------------------
      */

      if (employeeId) {
        await updateEmployee(employeeId, {
          firstName: data.firstName,
          lastName: data.lastName,
          fullName: employeeData.fullName,
          email: data.email,
          phone: data.phone,
          uan: data.uan || "",
          gender: data.gender as "Male" | "Female" | "Other",
          dob: data.dob,
          department: data.department,
          designation: data.designation,
          joiningDate: data.joiningDate,
          employmentType: data.employmentType as
            | "Full Time"
            | "Part Time"
            | "Contract"
            | "Intern",
          address: data.address,
          status: data.status || "Active",

          permissions: {
            ...existingPermissions,
            reports: reportsAccess,
          },
        });

        toast.success("Employee Updated Successfully");

        router.push(
          `/superadmin/companies/${companyId}/employees/${employeeId}`
        );

        return;
      }

      /*
      |--------------------------------------------------------------------------
      | CREATE MODE - Firebase Auth
      |--------------------------------------------------------------------------
      */

      const authResponse = await fetch(
        "/api/employee/create-user",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: employeeData.fullName,
            email: data.email,
            password: data.password,
          }),
        }
      );

      const authResult = await authResponse.json();

      if (!authResponse.ok || !authResult.success) {
        throw new Error(
          authResult.message ||
            "Failed to create employee account"
        );
      }

      /*
      |--------------------------------------------------------------------------
      | Generate Employee ID
      |--------------------------------------------------------------------------
      */

      const newEmployeeId = await generateEmployeeId(
        actualCompanyId,
        "employee"
      );

      /*
      |--------------------------------------------------------------------------
      | Create Firestore Employee
      |--------------------------------------------------------------------------
      */

      const {
        password,
        confirmPassword,
        reports,
        ...firestoreEmployeeData
      } = data;

      await createEmployee({
        ...firestoreEmployeeData,

        uid: authResult.uid,

        employeeId: newEmployeeId,

        companyId: actualCompanyId,

        fullName: employeeData.fullName,

        uan: data.uan || "",

        gender: data.gender as
          | "Male"
          | "Female"
          | "Other",

        employmentType: data.employmentType as
          | "Full Time"
          | "Part Time"
          | "Contract"
          | "Intern",

        photo: "",

        status: data.status || "Active",

        role: "employee",

        permissions: {
          reports: reportsAccess,
        },

        createdAt: null,
      } as any);

      toast.success(
        `Employee Created Successfully - ${newEmployeeId}`
      );

      router.push(
        `/superadmin/companies/${companyId}/employees`
      );
    } catch (error: any) {
      console.error("Employee submit error:", error);

      toast.error(
        error?.message ||
          (employeeId
            ? "Failed to update employee"
            : "Failed to create employee")
      );
    } finally {
      setLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | UI
  |--------------------------------------------------------------------------
  */

  const inputClass =
    "w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white";

  const labelClass = "mb-2 block text-sm font-medium text-slate-200";

  const errorClass = "mt-1 text-sm text-red-500";

  return (
    <div className="rounded-2xl bg-slate-900 p-6">

      <h2 className="mb-6 text-2xl font-bold text-white">
        {employeeId ? "Edit Employee" : "Create Employee"}
      </h2>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-6 md:grid-cols-2"
      >

        {/* Employee ID */}

        <div>
          <label className={labelClass}>Employee ID</label>

          <input
            value={
              employeeId
                ? actualEmployeeId || "Loading..."
                : "Automatically generated"
            }
            readOnly
            className={`${inputClass} bg-slate-800 text-slate-300`}
          />
        </div>

        {/* Company ID */}

        <div>
          <label className={labelClass}>Company ID</label>

          <input
            value={
              companyLoading
                ? "Loading..."
                : actualCompanyId
            }
            readOnly
            className={`${inputClass} bg-slate-800 text-slate-300`}
          />

          {!companyLoading && !actualCompanyId && (
            <p className={errorClass}>Company ID not found</p>
          )}
        </div>

        {/* First Name */}

        <div>
          <label className={labelClass}>First Name *</label>

          <input {...register("firstName")} className={inputClass} />

          <p className={errorClass}>
            {errors.firstName?.message}
          </p>
        </div>

        {/* Last Name */}

        <div>
          <label className={labelClass}>Last Name *</label>

          <input {...register("lastName")} className={inputClass} />

          <p className={errorClass}>
            {errors.lastName?.message}
          </p>
        </div>

        {/* Full Name */}

        <div>
          <label className={labelClass}>Full Name</label>

          <input
            value={fullName}
            readOnly
            className={`${inputClass} bg-slate-800 text-slate-300`}
          />
        </div>

        {/* Email */}

        <div>
          <label className={labelClass}>Login Email *</label>

          <input
            type="email"
            {...register("email")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.email?.message}
          </p>
        </div>

        {/* Phone */}

        <div>
          <label className={labelClass}>Phone *</label>

          <input
            {...register("phone")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.phone?.message}
          </p>
        </div>

        {/* UAN */}

        <div>
          <label className={labelClass}>UAN Number</label>

          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            {...register("uan", {
              setValueAs: (value: string) =>
                value.replace(/\D/g, "").slice(0, 12),
            })}
            placeholder="Enter 12 digit UAN"
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.uan?.message}
          </p>
        </div>

        {/* Password */}

        {!employeeId && (
          <div>
            <label className={labelClass}>Password *</label>

            <input
              type="password"
              {...register("password")}
              placeholder="Minimum 6 characters"
              className={inputClass}
            />

            <p className={errorClass}>
              {errors.password?.message}
            </p>
          </div>
        )}

        {/* Confirm Password */}

        {!employeeId && (
          <div>
            <label className={labelClass}>
              Confirm Password *
            </label>

            <input
              type="password"
              {...register("confirmPassword")}
              className={inputClass}
            />

            <p className={errorClass}>
              {errors.confirmPassword?.message}
            </p>
          </div>
        )}

        {/* Gender */}

        <div>
          <label className={labelClass}>Gender *</label>

          <select {...register("gender")} className={inputClass}>
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>

          <p className={errorClass}>
            {errors.gender?.message}
          </p>
        </div>

        {/* DOB */}

        <div>
          <label className={labelClass}>Date of Birth *</label>

          <input
            type="date"
            {...register("dob")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.dob?.message}
          </p>
        </div>

        {/* Department */}

        <div>
          <label className={labelClass}>Department *</label>

          <input
            {...register("department")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.department?.message}
          </p>
        </div>

        {/* Designation */}

        <div>
          <label className={labelClass}>Designation *</label>

          <input
            {...register("designation")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.designation?.message}
          </p>
        </div>

        {/* Joining Date */}

        <div>
          <label className={labelClass}>Joining Date *</label>

          <input
            type="date"
            {...register("joiningDate")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.joiningDate?.message}
          </p>
        </div>

        {/* Employment Type */}

        <div>
          <label className={labelClass}>Employment Type *</label>

          <select
            {...register("employmentType")}
            className={inputClass}
          >
            <option value="">Select Type</option>
            <option value="Full Time">Full Time</option>
            <option value="Part Time">Part Time</option>
            <option value="Contract">Contract</option>
            <option value="Intern">Intern</option>
          </select>

          <p className={errorClass}>
            {errors.employmentType?.message}
          </p>
        </div>

        {/* Employee Status */}

        <div>
          <label className={labelClass}>Employee Status *</label>

          <select
            {...register("status")}
            className={inputClass}
          >
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <p className={errorClass}>
            {errors.status?.message}
          </p>
        </div>

        {/* Address */}

        <div className="md:col-span-2">
          <label className={labelClass}>Address *</label>

          <textarea
            rows={4}
            {...register("address")}
            className={inputClass}
          />

          <p className={errorClass}>
            {errors.address?.message}
          </p>
        </div>

        {/* Reports Access */}

        <div className="rounded-xl border border-slate-700 bg-slate-800 p-4 md:col-span-2">

          <div className="flex items-center justify-between gap-4">

            <div>
              <h3 className="font-semibold text-white">
                Reports Access
              </h3>

              <p className="mt-1 text-sm text-slate-400">
                Allow this employee to access the Reports section.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setReportsAccess((prev) => !prev)
              }
              className={`relative h-7 w-14 rounded-full transition ${
                reportsAccess
                  ? "bg-cyan-600"
                  : "bg-slate-600"
              }`}
              aria-label="Toggle Reports Access"
              aria-pressed={reportsAccess}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                  reportsAccess ? "left-8" : "left-1"
                }`}
              />
            </button>

          </div>

          <p
            className={`mt-3 text-sm ${
              reportsAccess
                ? "text-green-400"
                : "text-slate-400"
            }`}
          >
            {reportsAccess
              ? "Reports Access Enabled"
              : "Reports Access Disabled"}
          </p>

        </div>

        {/* Submit */}

        <div className="md:col-span-2">

          <button
            type="submit"
            disabled={
              loading ||
              companyLoading ||
              !actualCompanyId
            }
            className="rounded-xl bg-cyan-600 px-8 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? employeeId
                ? "Updating..."
                : "Creating..."
              : employeeId
                ? "Update Employee"
                : "Create Employee"}
          </button>

        </div>

      </form>
    </div>
  );
}