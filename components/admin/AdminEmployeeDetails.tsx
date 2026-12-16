"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useParams } from "next/navigation";

import { useAuth } from "@/context/AuthContext";

import { getEmployeeById } from "@/services/employeeService";

import {
  getEmployeeAssignment,
  assignEmployeeSite,
} from "@/services/employeeAssignmentService";

import {
  getCompanySites,
} from "@/services/siteService";

import {
  getCompanyShifts,
} from "@/services/shiftService";

export default function AdminEmployeeDetails() {
  const params = useParams();

  const { employee: admin } = useAuth();

  const employeeId =
    params.employeeId as string;

  const [employee, setEmployee] =
    useState<any>(null);

  const [assignment, setAssignment] =
    useState<any>(null);

  const [sites, setSites] =
    useState<any[]>([]);

  const [shifts, setShifts] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [siteId, setSiteId] =
    useState("");

  const [shiftId, setShiftId] =
    useState("");

  useEffect(() => {
    if (!employeeId) {
      return;
    }

    if (!admin?.companyId) {
      return;
    }

    loadData();
  }, [
    employeeId,
    admin?.companyId,
  ]);

  async function loadData() {
    try {
      setLoading(true);

      if (!employeeId) {
        return;
      }

      if (!admin?.companyId) {
        toast.error(
          "Company information missing"
        );

        return;
      }

      /*
       * Employee
       */

      const employeeData =
        await getEmployeeById(
          employeeId
        );

      setEmployee(
        employeeData
      );

      /*
       * Existing Assignment
       */

      const assignmentData =
        (await getEmployeeAssignment(
          employeeId
        )) as any;

      if (assignmentData) {
        setAssignment(
          assignmentData
        );

        setSiteId(
          assignmentData.siteId ||
            ""
        );

        setShiftId(
          assignmentData.shiftId ||
            ""
        );
      } else {
        setAssignment(null);

        setSiteId("");

        setShiftId("");
      }

      /*
       * Sites + Shifts
       */

      const [
        siteData,
        shiftData,
      ] = await Promise.all([
        getCompanySites(
          admin.companyId
        ),

        getCompanyShifts(
          admin.companyId
        ),
      ]);

      /*
       * Only Active Sites
       */

      setSites(
        siteData.filter(
          (site: any) =>
            site.status === "Active"
        )
      );

      /*
       * Only Active Shifts
       */

      setShifts(
        shiftData.filter(
          (shift: any) =>
            shift.status === "Active"
        )
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load employee"
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * Selected Site
   */

  const selectedSite =
    sites.find(
      (site: any) =>
        site.id === siteId
    );

  /*
   * Selected Shift
   */

  const selectedShift =
    shifts.find(
      (shift: any) =>
        shift.id === shiftId
    );

  async function handleSaveAssignment(
    e: React.FormEvent
  ) {
    e.preventDefault();

    /*
     * Company validation
     */

    if (!admin?.companyId) {
      toast.error(
        "Company information missing"
      );

      return;
    }

    /*
     * Site validation
     */

    if (!siteId) {
      toast.error(
        "Please select a work site"
      );

      return;
    }

    if (!selectedSite) {
      toast.error(
        "Selected work site not found"
      );

      return;
    }

    /*
     * Site data validation
     */

    if (
      !selectedSite.siteName ||
      !selectedSite.siteName.trim()
    ) {
      toast.error(
        "Selected site has no site name"
      );

      return;
    }

    if (
      !selectedSite.address ||
      !selectedSite.address.trim()
    ) {
      toast.error(
        "Selected site has no address"
      );

      return;
    }

    const latitude =
      Number(
        selectedSite.latitude
      );

    const longitude =
      Number(
        selectedSite.longitude
      );

    if (
      Number.isNaN(latitude) ||
      Number.isNaN(longitude)
    ) {
      toast.error(
        "Selected site has invalid coordinates"
      );

      return;
    }

    /*
     * Shift validation
     */

    if (!shiftId) {
      toast.error(
        "Please select a shift"
      );

      return;
    }

    if (!selectedShift) {
      toast.error(
        "Selected shift not found"
      );

      return;
    }

    try {
      setSaving(true);

      /*
       * Save Employee Assignment
       */

      await assignEmployeeSite(
        employeeId,
        {
          companyId:
            admin.companyId,

          siteId:
            selectedSite.id,

          siteName:
            selectedSite.siteName.trim(),

          siteAddress:
            selectedSite.address.trim(),

          latitude,

          longitude,

          radius: 100,

          shiftId:
            selectedShift.id,
        }
      );

      toast.success(
        assignment
          ? "Site & Shift Updated"
          : "Site & Shift Assigned"
      );

      /*
       * Reload latest assignment
       */

      await loadData();
    } catch (error: any) {
      console.error(error);

      toast.error(
        error?.message ||
          "Failed to save assignment"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6 text-slate-400">
        Loading employee...
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6 text-red-400">
        Employee not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* Employee Information */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h1 className="text-2xl font-bold text-white">
          {employee.fullName}
        </h1>

        <div className="mt-4 grid gap-4 md:grid-cols-2">

          {/* Employee ID */}

          <div>
            <p className="text-sm text-slate-400">
              Employee ID
            </p>

            <p className="mt-1 text-white">
              {employee.employeeId}
            </p>
          </div>

          {/* Email */}

          <div>
            <p className="text-sm text-slate-400">
              Email
            </p>

            <p className="mt-1 text-white">
              {employee.email}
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

        </div>

      </div>

      {/* ================================================= */}
      {/* Work Site & Shift */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="mb-6">

          <h2 className="text-xl font-bold text-white">
            Work Site & Shift
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Assign the employee's permanent
            work location and shift.
          </p>

        </div>

        <form
          onSubmit={
            handleSaveAssignment
          }
          className="space-y-5"
        >

          {/* ================================================= */}
          {/* Work Site */}
          {/* ================================================= */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-200">
              Work Site
            </label>

            <select
              value={siteId}
              onChange={(e) =>
                setSiteId(
                  e.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            >

              <option value="">
                Select Work Site
              </option>

              {sites.map(
                (site) => (
                  <option
                    key={site.id}
                    value={site.id}
                  >
                    {site.siteName}
                  </option>
                )
              )}

            </select>

            {sites.length === 0 && (
              <p className="mt-2 text-xs text-orange-400">
                No active work sites found.
                Create a site from Settings → Sites.
              </p>
            )}

          </div>

          {/* ================================================= */}
          {/* Selected Site Information */}
          {/* ================================================= */}

          {selectedSite && (
            <div className="rounded-xl border border-cyan-900 bg-cyan-950/30 p-5">

              <p className="text-xs uppercase tracking-wide text-cyan-400">
                Selected Work Site
              </p>

              <h3 className="mt-2 text-lg font-semibold text-white">
                {selectedSite.siteName}
              </h3>

              <p className="mt-2 text-sm text-slate-300">
                {selectedSite.address}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-2">

                <div>

                  <p className="text-xs text-slate-500">
                    Latitude
                  </p>

                  <p className="mt-1 text-sm text-slate-300">
                    {selectedSite.latitude}
                  </p>

                </div>

                <div>

                  <p className="text-xs text-slate-500">
                    Longitude
                  </p>

                  <p className="mt-1 text-sm text-slate-300">
                    {selectedSite.longitude}
                  </p>

                </div>

              </div>

              <div className="mt-4 rounded-lg border border-cyan-900 bg-slate-950 p-3">

                <p className="text-xs text-cyan-400">
                  Attendance Geofence
                </p>

                <p className="mt-1 font-semibold text-white">
                  100 meters
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Employee Punch In and Punch Out
                  must happen within 100 meters
                  of this work site.
                </p>

              </div>

            </div>
          )}

          {/* ================================================= */}
          {/* Shift */}
          {/* ================================================= */}

          <div>

            <label className="mb-2 block text-sm font-medium text-slate-200">
              Shift
            </label>

            <select
              value={shiftId}
              onChange={(e) =>
                setShiftId(
                  e.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-white outline-none focus:border-cyan-500"
            >

              <option value="">
                Select Shift
              </option>

              {shifts.map(
                (shift) => (
                  <option
                    key={shift.id}
                    value={shift.id}
                  >
                    {shift.name} —{" "}
                    {shift.startTime}{" "}
                    to{" "}
                    {shift.endTime}
                  </option>
                )
              )}

            </select>

            {shifts.length === 0 && (
              <p className="mt-2 text-xs text-orange-400">
                No active shifts found.
                Create a shift from Settings.
              </p>
            )}

          </div>

          {/* ================================================= */}
          {/* Selected Shift Information */}
          {/* ================================================= */}

          {selectedShift && (
            <div className="rounded-xl border border-slate-700 bg-slate-950 p-4">

              <p className="text-xs uppercase tracking-wide text-slate-500">
                Assigned Shift
              </p>

              <p className="mt-2 font-semibold text-white">
                {selectedShift.name}
              </p>

              <p className="mt-1 text-sm text-slate-400">
                {selectedShift.startTime}{" "}
                -{" "}
                {selectedShift.endTime}
              </p>

            </div>
          )}

          {/* ================================================= */}
          {/* Assignment Information */}
          {/* ================================================= */}

          <div className="rounded-xl border border-cyan-900 bg-cyan-950/30 p-4">

            <p className="text-sm font-semibold text-cyan-300">
              Attendance Assignment
            </p>

            <p className="mt-2 text-xs leading-5 text-slate-400">
              The employee will use this assigned
              work site and shift for attendance.
              The employee cannot change the
              assigned site or shift.
            </p>

            <p className="mt-2 text-xs leading-5 text-slate-400">
              Any future change must be made by
              the Company Admin.
            </p>

          </div>

          {/* ================================================= */}
          {/* Save Button */}
          {/* ================================================= */}

          <button
            type="submit"
            disabled={
              saving ||
              sites.length === 0 ||
              shifts.length === 0
            }
            className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {saving
              ? "Saving..."
              : assignment
              ? "Update Site & Shift"
              : "Assign Site & Shift"}

          </button>

        </form>

      </div>

    </div>
  );
}