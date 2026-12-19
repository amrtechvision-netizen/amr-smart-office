"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import {
  getEmployeeById,
  updateEmployee,
} from "@/services/employeeService";

import {
  getEmployeeAssignment,
  assignEmployeeSite,
} from "@/services/employeeAssignmentService";

import { getCompanySites } from "@/services/siteService";
import { getCompanyShifts } from "@/services/shiftService";

import { useAuth } from "@/context/AuthContext";

type EmployeeStatus = "Active" | "Inactive";

type FormData = {
  firstName: string;
  lastName: string;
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
  status: EmployeeStatus;
  reports: boolean;
};

type Site = {
  id: string;
  companyId: string;
  siteName: string;
  address: string;
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  status?: string;
};

type Shift = {
  id: string;
  companyId: string;
  name: string;
  startTime: string;
  endTime: string;
  gracePeriod?: number;
  breakDuration?: number;
  status?: string;
};

type Assignment = {
  id?: string;
  employeeId?: string;
  companyId?: string;
  siteId?: string;
  siteName?: string;
  siteAddress?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  shiftId?: string;
};

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500";

const readOnlyClass =
  "w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-slate-400 outline-none";

const labelClass =
  "mb-2 block text-sm font-medium text-slate-200";

export default function AdminEmployeeEdit() {
  const router = useRouter();
  const params = useParams();

  const {
    employee: admin,
    loading: authLoading,
  } = useAuth();

  const employeeId =
    typeof params.employeeId === "string"
      ? params.employeeId
      : "";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingAssignment, setSavingAssignment] =
    useState(false);

  const [formData, setFormData] = useState<FormData>({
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
    status: "Active",
    reports: false,
  });

  const [employeeInfo, setEmployeeInfo] = useState({
    employeeId: "",
    companyId: "",
  });

  const [existingPermissions, setExistingPermissions] =
    useState<Record<string, any>>({});

  /*
   * =====================================================
   * ATTENDANCE ASSIGNMENT
   * =====================================================
   */

  const [sites, setSites] = useState<Site[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);

  const [assignment, setAssignment] =
    useState<Assignment | null>(null);

  const [selectedSiteId, setSelectedSiteId] =
    useState("");

  const [selectedShiftId, setSelectedShiftId] =
    useState("");

    const [selectedRadius, setSelectedRadius] =
  useState("200");

  const [assignmentLoading, setAssignmentLoading] =
    useState(true);

  /*
   * =====================================================
   * LOAD EMPLOYEE
   * =====================================================
   */

  useEffect(() => {
    if (authLoading) return;

    if (!admin?.companyId) {
      setLoading(false);
      toast.error("Company information not found");
      return;
    }

    if (!employeeId) {
      setLoading(false);
      toast.error("Employee ID is missing");
      return;
    }

    loadEmployee();
  }, [authLoading, admin, employeeId]);

  async function loadEmployee() {
    try {
      setLoading(true);

      if (!employeeId) {
        throw new Error("Employee ID is missing");
      }

      if (!admin?.companyId) {
        throw new Error("Company information not found");
      }

      const employee = await getEmployeeById(employeeId);

      if (!employee) {
        throw new Error("Employee not found");
      }

      /*
       * Company ownership security check.
       * Company Admin sirf apni company ke employees
       * ko edit kar sakta hai.
       */

      if (
        employee.companyId?.trim().toUpperCase() !==
        admin.companyId.trim().toUpperCase()
      ) {
        throw new Error(
          "You are not allowed to edit this employee"
        );
      }

      if (employee.role !== "employee") {
        throw new Error("Invalid employee record");
      }

      setEmployeeInfo({
        employeeId: employee.employeeId || employeeId,
        companyId: employee.companyId || admin.companyId,
      });

      const permissions =
        employee.permissions &&
        typeof employee.permissions === "object"
          ? employee.permissions
          : {};

      setExistingPermissions(permissions);

      setFormData({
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
        status:
          employee.status === "Inactive"
            ? "Inactive"
            : "Active",
        reports: permissions.reports === true,
      });

      await loadAttendanceAssignment(admin.companyId);
    } catch (error: any) {
      console.error("Failed to load employee:", error);

      toast.error(
        error?.message || "Failed to load employee"
      );

      router.push("/admin/employees");
    } finally {
      setLoading(false);
    }
  }

  /*
   * =====================================================
   * LOAD SITE / SHIFT / ASSIGNMENT
   * =====================================================
   */

  async function loadAttendanceAssignment(companyId: string) {
    try {
      setAssignmentLoading(true);

      const [
        companySites,
        companyShifts,
        employeeAssignment,
      ] = await Promise.all([
        getCompanySites(companyId),
        getCompanyShifts(companyId),
        getEmployeeAssignment(employeeId),
      ]);

      const normalizedSites =
        (companySites as Site[]).filter(
          (site) =>
            site.status === undefined ||
            site.status === "Active"
        );

      setSites(normalizedSites);

      const normalizedShifts =
        (companyShifts as Shift[]).filter(
          (shift) =>
            shift.status === undefined ||
            shift.status === "Active"
        );

      setShifts(normalizedShifts);

      if (employeeAssignment) {
        const currentAssignment =
          employeeAssignment as Assignment;

        setAssignment(currentAssignment);

        setSelectedSiteId(
          currentAssignment.siteId || ""
        );

        setSelectedShiftId(
          currentAssignment.shiftId || ""
        );

        setSelectedRadius(
  String(currentAssignment.radius || 200)
);
      } else {
        setAssignment(null);
        setSelectedSiteId("");
        setSelectedShiftId("");
        setSelectedRadius("200");
      }
    } catch (error: any) {
      console.error(
        "Failed to load attendance assignment:",
        error
      );

      toast.error(
        error?.message ||
          "Failed to load attendance assignment"
      );
    } finally {
      setAssignmentLoading(false);
    }
  }

  /*
   * =====================================================
   * EMPLOYEE FORM CHANGE
   * =====================================================
   */

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = e.target;

    if (name === "uan") {
      const numericValue = value
        .replace(/\D/g, "")
        .slice(0, 12);

      setFormData((prev) => ({
        ...prev,
        uan: numericValue,
      }));

      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  /*
   * =====================================================
   * UPDATE EMPLOYEE
   * =====================================================
   */

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!admin?.companyId) {
      toast.error("Company information not found");
      return;
    }

    if (!employeeId) {
      toast.error("Employee ID is missing");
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

    /*
     * Required field validation
     */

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
      toast.error(
        "UAN Number must be exactly 12 digits"
      );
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

    try {
      setSaving(true);

      /*
       * Employee ID, UID, companyId and role
       * intentionally unchanged.
       *
       * Existing permissions are preserved.
       * Only reports permission is updated.
       */

      await updateEmployee(employeeId, {
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`.trim(),
        email,
        phone,
        uan,
        gender: formData.gender
  ? (formData.gender as "Male" | "Female" | "Other")
  : undefined,
        dob: formData.dob,
        department,
        designation,
        joiningDate,
        employmentType: formData.employmentType
  ? (formData.employmentType as "Full Time" | "Part Time" | "Contract" | "Intern")
  : undefined,
        address: formData.address.trim(),
        status: formData.status,

        permissions: {
          ...existingPermissions,
          reports: formData.reports,
        },
      });

      toast.success("Employee updated successfully");

      router.push("/admin/employees");
      router.refresh();
    } catch (error: any) {
      console.error("Failed to update employee:", error);

      toast.error(
        error?.message || "Failed to update employee"
      );
    } finally {
      setSaving(false);
    }
  }

  /*
   * =====================================================
   * SAVE ATTENDANCE ASSIGNMENT
   * =====================================================
   */

  async function handleSaveAssignment() {
    if (!admin?.companyId) {
      toast.error("Company information not found");
      return;
    }

    if (!employeeId) {
      toast.error("Employee ID is missing");
      return;
    }

    if (!selectedSiteId) {
      toast.error("Please select a work site");
      return;
    }

    if (!selectedShiftId) {
      toast.error("Please select a shift");
      return;
    }

    const selectedSite = sites.find(
      (site) => site.id === selectedSiteId
    );

    if (!selectedSite) {
      toast.error("Selected work site not found");
      return;
    }

    const selectedShift = shifts.find(
      (shift) => shift.id === selectedShiftId
    );

    if (!selectedShift) {
      toast.error("Selected shift not found");
      return;
    }
    const radius = Number(selectedRadius);

if (
  !Number.isFinite(radius) ||
  radius <= 0
) {
  toast.error("Please enter a valid radius greater than 0 meters");
  return;
}

    const latitude = Number(selectedSite.latitude);
    const longitude = Number(selectedSite.longitude);

    if (
      Number.isNaN(latitude) ||
      Number.isNaN(longitude)
    ) {
      toast.error(
        "Selected work site has invalid coordinates"
      );
      return;
    }

    try {
      setSavingAssignment(true);

      await assignEmployeeSite(employeeId, {
        companyId: admin.companyId,
        siteId: selectedSite.id,
        siteName: selectedSite.siteName,
        siteAddress: selectedSite.address,
        latitude,
        longitude,
        radius,
        shiftId: selectedShift.id,
      });

      const updatedAssignment: Assignment = {
        employeeId,
        companyId: admin.companyId,
        siteId: selectedSite.id,
        siteName: selectedSite.siteName,
        siteAddress: selectedSite.address,
        latitude,
        longitude,
        radius,
        shiftId: selectedShift.id,
      };

      setAssignment(updatedAssignment);

      toast.success(
        "Attendance assignment updated successfully"
      );
    } catch (error: any) {
      console.error(
        "Failed to save attendance assignment:",
        error
      );

      toast.error(
        error?.message ||
          "Failed to save attendance assignment"
      );
    } finally {
      setSavingAssignment(false);
    }
  }

  /*
   * =====================================================
   * LOADING
   * =====================================================
   */

  if (authLoading || loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center text-slate-400">
        Loading employee...
      </div>
    );
  }

  if (!admin?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <h2 className="text-xl font-semibold text-white">
          Company information not found
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          Please contact your administrator.
        </p>
      </div>
    );
  }

  const selectedSite = sites.find(
    (site) => site.id === selectedSiteId
  );

  const selectedShift = shifts.find(
    (shift) => shift.id === selectedShiftId
  );

  /*
   * =====================================================
   * UI
   * =====================================================
   */

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <div>
        <button
          type="button"
          onClick={() => router.push("/admin/employees")}
          className="mb-4 text-sm text-cyan-400 hover:text-cyan-300"
        >
          ← Back to Employees
        </button>

        <h1 className="text-3xl font-bold text-white">
          Edit Employee
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Update employee information and attendance assignment
        </p>
      </div>

      {/* =================================================
          EMPLOYEE FORM
      ================================================= */}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900 p-6"
      >
        <div className="grid gap-5 md:grid-cols-2">
          {/* Employee ID */}

          <div>
            <label className={labelClass}>
              Employee ID
            </label>

            <input
              value={employeeInfo.employeeId}
              readOnly
              className={readOnlyClass}
            />
          </div>

          {/* Company ID */}

          <div>
            <label className={labelClass}>
              Company ID
            </label>

            <input
              value={employeeInfo.companyId}
              readOnly
              className={readOnlyClass}
            />
          </div>

          {/* First Name */}

          <div>
            <label className={labelClass}>
              First Name
            </label>

            <input
              type="text"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              placeholder="Enter first name"
              className={inputClass}
            />
          </div>

          {/* Last Name */}

          <div>
            <label className={labelClass}>
              Last Name
            </label>

            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              placeholder="Enter last name"
              className={inputClass}
            />
          </div>

          {/* Full Name */}

          <div>
            <label className={labelClass}>
              Full Name
            </label>

            <input
              type="text"
              value={`${formData.firstName} ${formData.lastName}`.trim()}
              readOnly
              className={readOnlyClass}
            />
          </div>

          {/* Login Email */}

          <div>
            <label className={labelClass}>
              Login Email
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              readOnly
              className={readOnlyClass}
            />

            <p className="mt-1 text-xs text-slate-500">
              Employee login email cannot be changed from this page.
            </p>
          </div>

          {/* Phone */}

          <div>
            <label className={labelClass}>
              Phone
            </label>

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
            <label className={labelClass}>
              UAN Number
            </label>

            <input
              type="text"
              name="uan"
              value={formData.uan}
              onChange={handleChange}
              placeholder="Enter 12 digit UAN number"
              inputMode="numeric"
              maxLength={12}
              className={inputClass}
            />

            <p className="mt-1 text-xs text-slate-500">
              Enter the employee's 12 digit UAN number.
            </p>
          </div>

          {/* Gender */}

          <div>
            <label className={labelClass}>
              Gender
            </label>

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
            <label className={labelClass}>
              Date of Birth
            </label>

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
            <label className={labelClass}>
              Department
            </label>

            <input
              type="text"
              name="department"
              value={formData.department}
              onChange={handleChange}
              placeholder="e.g. HR, IT, Sales"
              className={inputClass}
            />
          </div>

          {/* Designation */}

          <div>
            <label className={labelClass}>
              Designation
            </label>

            <input
              type="text"
              name="designation"
              value={formData.designation}
              onChange={handleChange}
              placeholder="e.g. Manager, Developer"
              className={inputClass}
            />
          </div>

          {/* Joining Date */}

          <div>
            <label className={labelClass}>
              Joining Date
            </label>

            <input
              type="date"
              name="joiningDate"
              value={formData.joiningDate}
              onChange={handleChange}
              className={inputClass}
            />

            <p className="mt-1 text-xs text-slate-500">
              Attendance will start from this date.
            </p>
          </div>

          {/* Employment Type */}

          <div>
            <label className={labelClass}>
              Employment Type
            </label>

            <select
              name="employmentType"
              value={formData.employmentType}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="">
                Select Employment Type
              </option>
              <option value="Full Time">
                Full Time
              </option>
              <option value="Part Time">
                Part Time
              </option>
              <option value="Contract">
                Contract
              </option>
              <option value="Intern">
                Intern
              </option>
            </select>
          </div>

          {/* Employee Status */}

          <div>
            <label className={labelClass}>
              Employee Status
            </label>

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
            <label className={labelClass}>
              Address
            </label>

            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={3}
              placeholder="Enter employee address"
              className={inputClass}
            />
          </div>

          {/* Reports Access */}

          <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950 p-4 md:col-span-2">
            <div>
              <p className="font-medium text-white">
                Reports Access
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Allow employee to access reports.
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                setFormData((prev) => ({
                  ...prev,
                  reports: !prev.reports,
                }))
              }
              className={`relative h-6 w-11 rounded-full transition ${
                formData.reports
                  ? "bg-cyan-600"
                  : "bg-slate-600"
              }`}
              aria-label="Toggle reports access"
              aria-pressed={formData.reports}
            >
              <span
                className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                  formData.reports
                    ? "left-6"
                    : "left-1"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Buttons */}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Updating Employee..."
              : "Update Employee"}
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

      {/* =================================================
          ATTENDANCE ASSIGNMENT
      ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">
        <div>
          <h2 className="text-xl font-bold text-white">
            Attendance Assignment
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Assign the employee's fixed work site and shift.
          </p>
        </div>

        {/* Assignment Rule */}

        <div className="mt-5 rounded-xl border border-yellow-900 bg-yellow-950/20 p-4">
          <p className="text-sm font-semibold text-yellow-300">
            Admin Controlled Assignment
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            The employee cannot change their work site or shift.
            Attendance will always use the assignment saved here.
          </p>
        </div>

        {assignmentLoading ? (
          <div className="mt-6 rounded-xl bg-slate-950 p-6 text-center text-slate-400">
            Loading attendance assignment...
          </div>
        ) : (
          <>
            {/* Current Assignment */}

            {assignment && (
              <div className="mt-6 rounded-xl border border-green-900 bg-green-950/20 p-5">
                <p className="text-sm font-semibold text-green-300">
                  Current Assignment
                </p>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      Work Site
                    </p>

                    <p className="mt-1 font-semibold text-white">
                      {assignment.siteName || "-"}
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      {assignment.siteAddress || "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Shift
                    </p>

                    <p className="mt-1 font-semibold text-white">
                      {shifts.find(
                        (item) =>
                          item.id === assignment.shiftId
                      )?.name ||
                        assignment.shiftId ||
                        "-"}
                    </p>

                    {shifts.find(
                      (item) =>
                        item.id === assignment.shiftId
                    ) && (
                      <p className="mt-1 text-sm text-slate-400">
                        {
                          shifts.find(
                            (item) =>
                              item.id === assignment.shiftId
                          )?.startTime
                        }{" "}
                        -{" "}
                        {
                          shifts.find(
                            (item) =>
                              item.id === assignment.shiftId
                          )?.endTime
                        }
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* No Assignment */}

            {!assignment && (
              <div className="mt-6 rounded-xl border border-slate-700 bg-slate-950 p-5">
                <p className="text-sm font-semibold text-slate-300">
                  No Attendance Assignment
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Assign a work site and shift below before the
                  employee can use attendance.
                </p>
              </div>
            )}

            {/* Selectors */}

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {/* Work Site */}

              <div>
                <label className={labelClass}>
                  Work Site
                </label>

                <select
                  value={selectedSiteId}
                  onChange={(e) =>
                    setSelectedSiteId(e.target.value)
                  }
                  disabled={savingAssignment}
                  className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <option value="">
                    Select work site
                  </option>

                  {sites.map((site) => (
                    <option
                      key={site.id}
                      value={site.id}
                    >
                      {site.siteName}
                    </option>
                  ))}
                </select>

                {selectedSite && (
                  <div className="mt-3 rounded-xl bg-slate-950 p-4">
                    <p className="text-xs text-slate-500">
                      Address
                    </p>

                    <p className="mt-1 text-sm text-slate-300">
                      {selectedSite.address}
                    </p>

                  </div>
                )}

                {sites.length === 0 && (
                  <p className="mt-2 text-xs text-yellow-400">
                    No active work sites found. Create a site first.
                  </p>
                )}
              </div>

              {/* Shift */}

              <div>
                <label className={labelClass}>
                  Shift
                </label>

                <select
                  value={selectedShiftId}
                  onChange={(e) =>
                    setSelectedShiftId(e.target.value)
                  }
                  disabled={savingAssignment}
                  className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  <option value="">
                    Select shift
                  </option>

                  {shifts.map((shift) => (
                    <option
                      key={shift.id}
                      value={shift.id}
                    >
                      {shift.name} ({shift.startTime} -{" "}
                      {shift.endTime})
                    </option>
                  ))}
                </select>

                {selectedShift && (
                  <div className="mt-3 rounded-xl bg-slate-950 p-4">
                    <p className="text-xs text-slate-500">
                      Shift Timing
                    </p>

                    <p className="mt-1 text-sm font-semibold text-cyan-400">
                      {selectedShift.startTime} -{" "}
                      {selectedShift.endTime}
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-slate-500">
                          Grace Period
                        </p>

                        <p className="mt-1 text-sm text-slate-300">
                          {Number(selectedShift.gracePeriod) || 0}{" "}
                          min
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-500">
                          Break
                        </p>

                        <p className="mt-1 text-sm text-slate-300">
                          {Number(selectedShift.breakDuration) || 0}{" "}
                          min
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {shifts.length === 0 && (
                  <p className="mt-2 text-xs text-yellow-400">
                    No active shifts found. Create a shift first.
                  </p>
                )}
              </div>
            </div>

            {/* Manual Geofence Radius */}

<div className="mt-5 max-w-md">
  <label className="mb-2 block text-sm font-medium text-slate-200">
    Location Radius (Meters)
  </label>

  <input
    type="number"
    min="1"
    step="1"
    value={selectedRadius}
    onChange={(e) =>
      setSelectedRadius(e.target.value)
    }
    disabled={savingAssignment}
    placeholder="Enter radius in meters"
    className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500 disabled:opacity-50"
  />

  <p className="mt-1 text-xs text-slate-500">
    Default is 200 meters. You can manually change
    the allowed attendance location radius.
  </p>
</div>

            {/* Save Assignment */}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleSaveAssignment}
                disabled={
                  savingAssignment ||
                  sites.length === 0 ||
                  shifts.length === 0
                }
                className="rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingAssignment
                  ? "Saving Assignment..."
                  : assignment
                  ? "Update Assignment"
                  : "Assign Site & Shift"}
              </button>

              <p className="text-xs text-slate-500">
                Changing this assignment affects the employee's
                future attendance punches.
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}