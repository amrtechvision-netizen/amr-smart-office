"use client";

import { useEffect, useState } from "react";
import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  createEmployee,
  getEmployeeById,
  updateEmployee,
  generateEmployeeId,
} from "@/services/employeeService";

import { getCompany } from "@/services/companyService";

import toast from "react-hot-toast";

import {
  useForm,
} from "react-hook-form";

import {
  zodResolver,
} from "@hookform/resolvers/zod";

import {
  employeeSchema,
  EmployeeFormData,
} from "@/lib/validations/employeeSchema";

export default function EmployeeForm() {
  const params = useParams();
  const router = useRouter();

  /*
  |--------------------------------------------------------------------------
  | Route Params
  |--------------------------------------------------------------------------
  */

  const companyId =
    typeof params.companyId === "string"
      ? params.companyId
      : "";

  const employeeId =
    typeof params.employeeId === "string"
      ? params.employeeId
      : undefined;

  /*
  |--------------------------------------------------------------------------
  | State
  |--------------------------------------------------------------------------
  */

  const [loading, setLoading] = useState(false);

  const [companyLoading, setCompanyLoading] =
    useState(true);

  const [actualCompanyId, setActualCompanyId] =
    useState("");

  // Reports Permission
  const [reportsAccess, setReportsAccess] =
    useState(false);

  // Preserve existing employee permissions
  const [existingPermissions, setExistingPermissions] =
    useState<Record<string, boolean>>({});

  /*
  |--------------------------------------------------------------------------
  | Form
  |--------------------------------------------------------------------------
  */

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
  });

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

      const employee =
        await getEmployeeById(employeeId);

      if (!employee) {
        toast.error("Employee not found");
        return;
      }

      // Load existing permissions
      setExistingPermissions(
        employee.permissions || {}
      );

      // Load Reports Access
      setReportsAccess(
        employee.permissions?.reports === true
      );

      reset({
        firstName:
          employee.firstName || "",

        lastName:
          employee.lastName || "",

        email:
          employee.email || "",

        phone:
          employee.phone || "",

        gender:
          employee.gender || "",

        dob:
          employee.dob || "",

        department:
          employee.department || "",

        designation:
          employee.designation || "",

        joiningDate:
          employee.joiningDate || "",

        employmentType:
          employee.employmentType || "",

        address:
          employee.address || "",

        password: "",

        confirmPassword: "",
      } as EmployeeFormData);
    } catch (error) {
      console.error(
        "Failed to load employee:",
        error
      );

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

      if (!companyId) {
        throw new Error(
          "Company document ID is missing"
        );
      }

      const company =
        await getCompany(companyId);

      if (!company) {
        throw new Error("Company not found");
      }

      if (!company.companyId) {
        throw new Error(
          "Company ID is missing in company record"
        );
      }

      setActualCompanyId(
        company.companyId
          .trim()
          .toUpperCase()
      );
    } catch (error) {
      console.error(
        "Failed to load company:",
        error
      );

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

  async function onSubmit(
    data: EmployeeFormData
  ) {
    try {
      setLoading(true);

      /*
      |--------------------------------------------------------------------------
      | Validate Company ID
      |--------------------------------------------------------------------------
      */

      if (!companyId) {
        throw new Error(
          "Company document ID is missing"
        );
      }

      if (!actualCompanyId) {
        throw new Error(
          "Company ID is missing"
        );
      }

      /*
      |--------------------------------------------------------------------------
      | EDIT MODE
      |--------------------------------------------------------------------------
      */

      if (employeeId) {
        await updateEmployee(
          employeeId,
          {
            firstName:
              data.firstName,

            lastName:
              data.lastName,

            fullName:
              `${data.firstName} ${data.lastName}`,

            email:
              data.email,

            phone:
              data.phone,

            gender:
              data.gender as
                | "Male"
                | "Female"
                | "Other",

            dob:
              data.dob,

            department:
              data.department,

            designation:
              data.designation,

            joiningDate:
              data.joiningDate,

            employmentType:
              data.employmentType as
                | "Full Time"
                | "Part Time"
                | "Contract"
                | "Intern",

            address:
              data.address,

            // Reports Permission
            permissions: {
              ...existingPermissions,
              reports: reportsAccess,
            },
          }
        );

        toast.success(
          "Employee Updated Successfully"
        );

        router.push(
          `/superadmin/companies/${companyId}/employees/${employeeId}`
        );

        return;
      }

      /*
      |--------------------------------------------------------------------------
      | CREATE MODE
      |--------------------------------------------------------------------------
      */

      if (!data.password) {
        throw new Error(
          "Password is required"
        );
      }

      /*
      |--------------------------------------------------------------------------
      | Create Firebase Auth User
      |--------------------------------------------------------------------------
      */

      const authResponse =
        await fetch(
          "/api/employee/create-user",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              name:
                `${data.firstName} ${data.lastName}`,

              email:
                data.email,

              password:
                data.password,
            }),
          }
        );

      const authResult =
        await authResponse.json();

      if (
        !authResponse.ok ||
        !authResult.success
      ) {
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

      const newEmployeeId =
        await generateEmployeeId(
          actualCompanyId,
          "employee"
        );

      /*
      |--------------------------------------------------------------------------
      | Create Firestore Employee
      |--------------------------------------------------------------------------
      */

      await createEmployee({
        ...data,

        gender:
          data.gender as
            | "Male"
            | "Female"
            | "Other",

        employmentType:
          data.employmentType as
            | "Full Time"
            | "Part Time"
            | "Contract"
            | "Intern",

        uid:
          authResult.uid,

        employeeId:
          newEmployeeId,

        companyId:
          actualCompanyId,

        fullName:
          `${data.firstName} ${data.lastName}`,

        photo: "",

        status: "Active",

        role: "employee",

        // Reports Permission Default OFF
        permissions: {
          reports: false,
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
      console.error(
        "Employee submit error:",
        error
      );

      toast.error(
        error?.message ||
          (
            employeeId
              ? "Failed to update employee"
              : "Failed to create employee"
          )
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

  return (
    <div className="rounded-2xl bg-slate-900 p-6">

      <h2 className="mb-6 text-2xl font-bold text-white">
        {employeeId
          ? "Edit Employee"
          : "Create Employee"}
      </h2>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-6 md:grid-cols-2"
      >

        {/* Company ID */}

        <div className="md:col-span-2">
          <label className="mb-2 block">
            Company ID{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            value={
              companyLoading
                ? "Loading..."
                : actualCompanyId
            }
            readOnly
            className="w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-300"
          />

          {!companyLoading &&
            !actualCompanyId && (
              <p className="mt-1 text-sm text-red-500">
                Company ID not found
              </p>
            )}
        </div>

        {/* First Name */}

        <div>
          <label className="mb-2 block">
            First Name{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            {...register("firstName")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.firstName?.message}
          </p>
        </div>

        {/* Last Name */}

        <div>
          <label className="mb-2 block">
            Last Name{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            {...register("lastName")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.lastName?.message}
          </p>
        </div>

        {/* Email */}

        <div>
          <label className="mb-2 block">
            Email{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            type="email"
            {...register("email")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.email?.message}
          </p>
        </div>

        {/* Phone */}

        <div>
          <label className="mb-2 block">
            Phone{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            {...register("phone")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.phone?.message}
          </p>
        </div>

        {/* Password */}

        {!employeeId && (
          <div>
            <label className="mb-2 block">
              Password{" "}
              <span className="text-red-500">*</span>
            </label>

            <input
              type="password"
              {...register("password")}
              placeholder="Enter password"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
            />

            <p className="mt-1 text-sm text-red-500">
              {errors.password?.message}
            </p>
          </div>
        )}

        {/* Confirm Password */}

        {!employeeId && (
          <div>
            <label className="mb-2 block">
              Confirm Password{" "}
              <span className="text-red-500">*</span>
            </label>

            <input
              type="password"
              {...register("confirmPassword")}
              placeholder="Confirm password"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
            />

            <p className="mt-1 text-sm text-red-500">
              {errors.confirmPassword?.message}
            </p>
          </div>
        )}

        {/* Gender */}

        <div>
          <label className="mb-2 block">
            Gender{" "}
            <span className="text-red-500">*</span>
          </label>

          <select
            {...register("gender")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>

          <p className="mt-1 text-sm text-red-500">
            {errors.gender?.message}
          </p>
        </div>

        {/* DOB */}

        <div>
          <label className="mb-2 block">
            Date of Birth{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            type="date"
            {...register("dob")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.dob?.message}
          </p>
        </div>

        {/* Department */}

        <div>
          <label className="mb-2 block">
            Department{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            {...register("department")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.department?.message}
          </p>
        </div>

        {/* Designation */}

        <div>
          <label className="mb-2 block">
            Designation{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            {...register("designation")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.designation?.message}
          </p>
        </div>

        {/* Joining Date */}

        <div>
          <label className="mb-2 block">
            Joining Date{" "}
            <span className="text-red-500">*</span>
          </label>

          <input
            type="date"
            {...register("joiningDate")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.joiningDate?.message}
          </p>
        </div>

        {/* Employment Type */}

        <div>
          <label className="mb-2 block">
            Employment Type{" "}
            <span className="text-red-500">*</span>
          </label>

          <select
            {...register("employmentType")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          >
            <option value="">Select Type</option>
            <option value="Full Time">Full Time</option>
            <option value="Part Time">Part Time</option>
            <option value="Contract">Contract</option>
            <option value="Intern">Intern</option>
          </select>

          <p className="mt-1 text-sm text-red-500">
            {errors.employmentType?.message}
          </p>
        </div>

        {/* Address */}

        <div className="md:col-span-2">
          <label className="mb-2 block">
            Address{" "}
            <span className="text-red-500">*</span>
          </label>

          <textarea
            rows={4}
            {...register("address")}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3"
          />

          <p className="mt-1 text-sm text-red-500">
            {errors.address?.message}
          </p>
        </div>

        {/* Reports Access */}

        <div className="md:col-span-2 rounded-xl border border-slate-700 bg-slate-800 p-4">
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
                  reportsAccess
                    ? "left-8"
                    : "left-1"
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