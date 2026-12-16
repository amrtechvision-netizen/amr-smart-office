"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";

import { getEmployeeById } from "@/services/employeeService";
import { getEmployeeAssignment } from "@/services/employeeAssignmentService";
import { getCompanySites } from "@/services/siteService";
import { getCompanyShifts } from "@/services/shiftService";

type Employee = {
  id: string;
  employeeId?: string;
  companyId?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  employmentType?: string;
  status?: string;
  role?: string;
};

type Assignment = {
  companyId?: string;
  siteId?: string;
  siteName?: string;
  siteAddress?: string;
  latitude?: number;
  longitude?: number;
  radius?: number;
  shiftId?: string;
};

type Site = {
  id: string;
  siteName?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  status?: string;
};

type Shift = {
  id: string;
  name?: string;
  startTime?: string;
  endTime?: string;
  status?: string;
};

export default function SuperAdminEmployeeDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const employeeId =
    params.employeeId as string;

  const [employee, setEmployee] =
    useState<Employee | null>(null);

  const [assignment, setAssignment] =
    useState<Assignment | null>(null);

  const [site, setSite] =
    useState<Site | null>(null);

  const [shift, setShift] =
    useState<Shift | null>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    if (!employeeId) return;

    loadData();
  }, [employeeId]);

  async function loadData() {
    try {
      setLoading(true);

      /*
       * ================================================
       * EMPLOYEE
       * ================================================
       */

      const employeeData =
        await getEmployeeById(
          employeeId
        );

      if (!employeeData) {
        setEmployee(null);
        return;
      }

      setEmployee(
        employeeData as Employee
      );

      /*
       * ================================================
       * ASSIGNMENT
       * ================================================
       */

      const assignmentData =
        (await getEmployeeAssignment(
          employeeId
        )) as Assignment | null;

      setAssignment(
        assignmentData
      );

      /*
       * ================================================
       * SITE + SHIFT
       * ================================================
       */

      if (assignmentData?.companyId) {
        const [
          siteData,
          shiftData,
        ] = await Promise.all([
          getCompanySites(
            assignmentData.companyId
          ),
          getCompanyShifts(
            assignmentData.companyId
          ),
        ]);

        /*
         * Find assigned site
         */

        const selectedSite =
          siteData.find(
            (item: Site) =>
              item.id ===
              assignmentData.siteId
          ) || null;

        /*
         * Find assigned shift
         */

        const selectedShift =
          shiftData.find(
            (item: Shift) =>
              item.id ===
              assignmentData.shiftId
          ) || null;

        setSite(
          selectedSite
        );

        setShift(
          selectedShift
        );
      } else {
        setSite(null);
        setShift(null);
      }
    } catch (error) {
      console.error(
        "Failed to load employee details:",
        error
      );

      toast.error(
        "Failed to load employee details"
      );
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center text-slate-400">
        Loading employee details...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center">

        <p className="text-xl font-semibold text-white">
          Employee not found
        </p>

        <button
          type="button"
          onClick={() => router.back()}
          className="mt-5 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-700"
        >
          Go Back
        </button>

      </div>
    );
  }

  const displayName =
    employee.fullName ||
    `${employee.firstName || ""} ${
      employee.lastName || ""
    }`.trim() ||
    "-";

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

        <div>

          <button
            type="button"
            onClick={() => router.back()}
            className="mb-3 text-sm text-cyan-400 hover:text-cyan-300"
          >
            ← Back to Employees
          </button>

          <h1 className="text-3xl font-bold text-white">
            Employee Details
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            View complete employee information
          </p>

        </div>

        <div>

          <span
            className={
              employee.status ===
              "Active"
                ? "rounded-full bg-green-500/20 px-4 py-2 text-sm font-medium text-green-400"
                : "rounded-full bg-red-500/20 px-4 py-2 text-sm font-medium text-red-400"
            }
          >
            {employee.status ||
              "Inactive"}
          </span>

        </div>

      </div>

      {/* ================================================= */}
      {/* BASIC INFORMATION */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="text-xl font-bold text-white">
          Employee Information
        </h2>

        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">

          {/* Employee ID */}

          <div>
            <p className="text-sm text-slate-400">
              Employee ID
            </p>

            <p className="mt-1 font-mono font-semibold text-cyan-400">
              {employee.employeeId ||
                "-"}
            </p>
          </div>

          {/* Name */}

          <div>
            <p className="text-sm text-slate-400">
              Full Name
            </p>

            <p className="mt-1 font-semibold text-white">
              {displayName}
            </p>
          </div>

          {/* Company ID */}

          <div>
            <p className="text-sm text-slate-400">
              Company ID
            </p>

            <p className="mt-1 font-mono font-semibold text-indigo-400">
              {employee.companyId ||
                "-"}
            </p>
          </div>

          {/* Email */}

          <div>
            <p className="text-sm text-slate-400">
              Email
            </p>

            <p className="mt-1 text-white">
              {employee.email ||
                "-"}
            </p>
          </div>

          {/* Phone */}

          <div>
            <p className="text-sm text-slate-400">
              Phone
            </p>

            <p className="mt-1 text-white">
              {employee.phone ||
                "-"}
            </p>
          </div>

          {/* Department */}

          <div>
            <p className="text-sm text-slate-400">
              Department
            </p>

            <p className="mt-1 text-white">
              {employee.department ||
                "-"}
            </p>
          </div>

          {/* Designation */}

          <div>
            <p className="text-sm text-slate-400">
              Designation
            </p>

            <p className="mt-1 text-white">
              {employee.designation ||
                "-"}
            </p>
          </div>

          {/* Employment Type */}

          <div>
            <p className="text-sm text-slate-400">
              Employment Type
            </p>

            <p className="mt-1 text-white">
              {employee.employmentType ||
                "-"}
            </p>
          </div>

          {/* Role */}

          <div>
            <p className="text-sm text-slate-400">
              Role
            </p>

            <p className="mt-1 text-white">
              {employee.role ||
                "employee"}
            </p>
          </div>

        </div>

      </div>

      {/* ================================================= */}
      {/* WORK SITE */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-6">

          <h2 className="text-xl font-bold text-white">
            Work Site
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Current attendance work location
          </p>

        </div>

        {!assignment ? (

          <div className="rounded-xl border border-yellow-900 bg-yellow-950/30 p-5">

            <p className="font-semibold text-yellow-400">
              No Work Site Assigned
            </p>

            <p className="mt-2 text-sm text-slate-400">
              This employee does not currently
              have a work site assignment.
            </p>

          </div>

        ) : (

          <div className="rounded-xl border border-cyan-900 bg-cyan-950/30 p-5">

            <p className="text-xs uppercase tracking-wide text-cyan-400">
              Assigned Work Site
            </p>

            <h3 className="mt-2 text-xl font-semibold text-white">
              {assignment.siteName ||
                site?.siteName ||
                "-"}
            </h3>

            <p className="mt-2 text-sm text-slate-300">
              {assignment.siteAddress ||
                site?.address ||
                "-"}
            </p>

            <div className="mt-5 grid gap-5 md:grid-cols-3">

              <div>
                <p className="text-xs text-slate-500">
                  Latitude
                </p>

                <p className="mt-1 text-sm text-slate-300">
                  {assignment.latitude ??
                    site?.latitude ??
                    "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Longitude
                </p>

                <p className="mt-1 text-sm text-slate-300">
                  {assignment.longitude ??
                    site?.longitude ??
                    "-"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Geofence Radius
                </p>

                <p className="mt-1 text-sm font-semibold text-white">
                  {assignment.radius ||
                    100} meters
                </p>
              </div>

            </div>

          </div>

        )}

      </div>

      {/* ================================================= */}
      {/* SHIFT */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-6">

          <h2 className="text-xl font-bold text-white">
            Assigned Shift
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Current attendance shift
          </p>

        </div>

        {!assignment?.shiftId ? (

          <div className="rounded-xl border border-yellow-900 bg-yellow-950/30 p-5">

            <p className="font-semibold text-yellow-400">
              No Shift Assigned
            </p>

            <p className="mt-2 text-sm text-slate-400">
              This employee does not currently
              have a shift assignment.
            </p>

          </div>

        ) : (

          <div className="rounded-xl border border-slate-700 bg-slate-950 p-5">

            <p className="text-xs uppercase tracking-wide text-slate-500">
              Current Shift
            </p>

            <h3 className="mt-2 text-xl font-semibold text-white">
              {shift?.name ||
                "Assigned Shift"}
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              {shift?.startTime ||
                "-"}{" "}
              -{" "}
              {shift?.endTime ||
                "-"}
            </p>

          </div>

        )}

      </div>

      {/* ================================================= */}
      {/* ATTENDANCE ASSIGNMENT NOTICE */}
      {/* ================================================= */}

      <div className="rounded-2xl border border-cyan-900 bg-cyan-950/30 p-6">

        <h2 className="text-lg font-bold text-cyan-300">
          Attendance Assignment
        </h2>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          This employee's attendance uses the
          currently assigned work site and shift.
          The employee cannot change these
          assignments.
        </p>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Work Site and Shift changes are
          controlled by the Company Admin.
        </p>

        <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950 p-4">

          <div className="grid gap-4 md:grid-cols-3">

            <div>
              <p className="text-xs text-slate-500">
                Assignment Company
              </p>

              <p className="mt-1 font-mono text-sm font-semibold text-cyan-400">
                {assignment?.companyId ||
                  employee.companyId ||
                  "-"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Site Assignment
              </p>

              <p className="mt-1 text-sm font-semibold text-white">
                {assignment
                  ? "Assigned"
                  : "Not Assigned"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Shift Assignment
              </p>

              <p className="mt-1 text-sm font-semibold text-white">
                {assignment?.shiftId
                  ? "Assigned"
                  : "Not Assigned"}
              </p>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}