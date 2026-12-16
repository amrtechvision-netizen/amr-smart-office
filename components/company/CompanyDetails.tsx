"use client";

import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";


import { getCompany } from "@/services/companyService";
import { Company } from "@/types/company";

export default function CompanyDetails() {
  const params = useParams();

  /*
   * URL:
   * /superadmin/companies/ZSN0001
   *
   * Yahan ZSN0001 manual Company ID hai.
   */
  const companyId = params.companyId as string;

  const [company, setCompany] =
    useState<Company | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [stats, setStats] = useState({
    totalAdmins: 0,
    totalEmployees: 0,
    activeEmployees: 0,
    pendingLeaves: 0,
  });

  /*
   * =====================================================
   * LOAD COMPANY
   * =====================================================
   */

  useEffect(() => {
    if (!companyId) return;

    loadCompany();
  }, [companyId]);

  async function loadCompany() {
    try {
      setLoading(true);

      const normalizedCompanyId =
        companyId.trim().toUpperCase();

      console.log(
        "Loading company:",
        normalizedCompanyId
      );

      /*
       * getCompany manual Company ID se company
       * find karega.
       *
       * Example:
       * ZSN0001
       */
      const data =
        await getCompany(
          normalizedCompanyId
        );

      if (!data) {
        console.error(
          "Company not found:",
          normalizedCompanyId
        );

        setCompany(null);
        return;
      }

      console.log(
        "Company loaded:",
        data
      );

      setCompany(data);

      /*
       * Company milne ke baad stats load karo.
       */
      await loadStats(
        data.companyId ||
          normalizedCompanyId
      );
    } catch (error) {
      console.error(
        "Failed to load company:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * =====================================================
   * LOAD COMPANY STATISTICS
   * =====================================================
   *
   * IMPORTANT:
   *
   * Admin aur Employee ke liye ALAG query hai.
   *
   * Isse employee list mein admin kabhi nahi aayega.
   */

  async function loadStats(
    actualCompanyId: string
  ) {
    try {
      if (!actualCompanyId) {
        console.error(
          "Company ID missing while loading stats"
        );
        return;
      }

      const normalizedCompanyId =
        actualCompanyId
          .trim()
          .toUpperCase();

      console.log(
        "Loading stats for:",
        normalizedCompanyId
      );

      /*
       * =================================================
       * GET EMPLOYEES ONLY
       * =================================================
       */

      const employeeQuery =
        query(
          collection(
            db,
            "employees"
          ),
          where(
            "companyId",
            "==",
            normalizedCompanyId
          ),
          where(
            "role",
            "==",
            "employee"
          )
        );

      const employeeSnapshot =
        await getDocs(
          employeeQuery
        );

      /*
       * Total Employees
       */
      const totalEmployees =
        employeeSnapshot.size;

      /*
       * Active Employees
       */
      const activeEmployees =
        employeeSnapshot.docs.filter(
          (employeeDoc) => {
            const data =
              employeeDoc.data();

            return (
              data.status ===
              "Active"
            );
          }
        ).length;

      /*
       * =================================================
       * GET ADMINS ONLY
       * =================================================
       */

      const adminQuery =
        query(
          collection(
            db,
            "employees"
          ),
          where(
            "companyId",
            "==",
            normalizedCompanyId
          ),
          where(
            "role",
            "==",
            "admin"
          )
        );

      const adminSnapshot =
        await getDocs(
          adminQuery
        );

      /*
       * Total Company Admins
       */
      const totalAdmins =
        adminSnapshot.size;

      /*
       * Pending Leaves
       *
       * Leave system abhi implement nahi hua.
       */
      const pendingLeaves = 0;

      console.log(
        "Company Stats:",
        {
          totalAdmins,
          totalEmployees,
          activeEmployees,
          pendingLeaves,
        }
      );

      setStats({
        totalAdmins,
        totalEmployees,
        activeEmployees,
        pendingLeaves,
      });
    } catch (error) {
      console.error(
        "Failed to load company stats:",
        error
      );
    }
  }

  /*
   * =====================================================
   * LOADING
   * =====================================================
   */

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-slate-400">
          Loading company details...
        </p>
      </div>
    );
  }

  /*
   * =====================================================
   * COMPANY NOT FOUND
   * =====================================================
   */

  if (!company) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center">
        <h2 className="text-2xl font-bold text-white">
          Company not found
        </h2>

        <p className="mt-2 text-slate-400">
          Company ID:
          {" "}
          {companyId}
        </p>

        <Link
          href="/superadmin/companies"
          className="mt-5 inline-block rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-700"
        >
          Back to Companies
        </Link>
      </div>
    );
  }

  /*
   * =====================================================
   * PAGE
   * =====================================================
   */

  return (
    <div className="space-y-6">

      {/* ================================================= */}
      {/* COMPANY HEADER */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>
            <h1 className="text-3xl font-bold text-white">
              {company.companyName}
            </h1>

            <p className="mt-2 text-cyan-400">
              Company ID:
              {" "}
              <span className="font-semibold">
                {company.companyId}
              </span>
            </p>
          </div>

          <span className="w-fit rounded-full bg-green-600 px-4 py-2 text-sm font-semibold text-white">
            {company.status || "Active"}
          </span>

        </div>

        {/* ================================================= */}
        {/* COMPANY DETAILS */}
        {/* ================================================= */}

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          {/* Owner */}

          <div className="rounded-xl bg-slate-800 p-5">
            <p className="text-sm text-slate-400">
              Owner
            </p>

            <p className="mt-2 text-lg font-semibold text-white">
              {company.ownerName || "-"}
            </p>
          </div>

          {/* Email */}

          <div className="rounded-xl bg-slate-800 p-5">
            <p className="text-sm text-slate-400">
              Email
            </p>

            <p className="mt-2 break-all text-lg font-semibold text-white">
              {company.email || "-"}
            </p>
          </div>

          {/* Employees */}

          <div className="rounded-xl bg-slate-800 p-5">
            <p className="text-sm text-slate-400">
              Employee Count
            </p>

            <p className="mt-2 text-lg font-semibold text-white">
              {stats.totalEmployees}
            </p>
          </div>

          {/* Plan */}

          <div className="rounded-xl bg-slate-800 p-5">
            <p className="text-sm text-slate-400">
              Plan
            </p>

            <p className="mt-2 text-lg font-semibold text-white">
              {company.plan || "-"}
            </p>
          </div>

        </div>
      </div>

      {/* ================================================= */}
      {/* STATISTICS CARDS */}
      {/* ================================================= */}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

        {/* TOTAL EMPLOYEES */}

        <Link
          href={`/superadmin/companies/${company.companyId}/employees`}
          className="rounded-xl bg-cyan-600 p-6 transition hover:scale-[1.02] hover:bg-cyan-700"
        >
          <p className="text-sm font-medium text-white/80">
            Total Employees
          </p>

          <h2 className="mt-2 text-4xl font-bold text-white">
            {stats.totalEmployees}
          </h2>

          <p className="mt-2 text-sm text-white/70">
            View all employees →
          </p>
        </Link>

        {/* COMPANY ADMINS */}

        <Link
          href={`/superadmin/companies/${company.companyId}/admins`}
          className="rounded-xl bg-indigo-600 p-6 transition hover:scale-[1.02] hover:bg-indigo-700"
        >
          <p className="text-sm font-medium text-white/80">
            Company Admins
          </p>

          <h2 className="mt-2 text-4xl font-bold text-white">
            {stats.totalAdmins}
          </h2>

          <p className="mt-2 text-sm text-white/70">
            View all admins →
          </p>
        </Link>

        {/* ACTIVE EMPLOYEES */}

        <Link
          href={`/superadmin/companies/${company.companyId}/employees`}
          className="rounded-xl bg-green-600 p-6 transition hover:scale-[1.02] hover:bg-green-700"
        >
          <p className="text-sm font-medium text-white/80">
            Active Employees
          </p>

          <h2 className="mt-2 text-4xl font-bold text-white">
            {stats.activeEmployees}
          </h2>

          <p className="mt-2 text-sm text-white/70">
            View active employees →
          </p>
        </Link>

        {/* PENDING LEAVES */}

        <Link
          href={`/superadmin/companies/${company.companyId}/employees`}
          className="rounded-xl bg-orange-600 p-6 transition hover:scale-[1.02] hover:bg-orange-700"
        >
          <p className="text-sm font-medium text-white/80">
            Pending Leaves
          </p>

          <h2 className="mt-2 text-4xl font-bold text-white">
            {stats.pendingLeaves}
          </h2>

          <p className="mt-2 text-sm text-white/70">
            View leave requests →
          </p>
        </Link>

      </div>

      {/* ================================================= */}
      {/* MANAGEMENT CARDS */}
      {/* ================================================= */}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

        {/* COMPANY ADMINS */}

        <Link
          href={`/superadmin/companies/${company.companyId}/admins`}
          className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
        >
          <h2 className="text-xl font-semibold text-white">
            👤 Company Admins
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Create, edit and delete company admins
          </p>

          <p className="mt-4 text-2xl font-bold text-indigo-400">
            {stats.totalAdmins}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Total Admins
          </p>
        </Link>

        {/* EMPLOYEES */}

        <Link
          href={`/superadmin/companies/${company.companyId}/employees`}
          className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
        >
          <h2 className="text-xl font-semibold text-white">
            👥 Employees
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            View and manage company employees
          </p>

          <p className="mt-4 text-2xl font-bold text-cyan-400">
            {stats.totalEmployees}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            Total Employees
          </p>
        </Link>

        {/* ATTENDANCE */}

        <Link
          href={`/superadmin/companies/${company.companyId}/attendance`}
          className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
        >
          <h2 className="text-xl font-semibold text-white">
            ⏰ Attendance
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Attendance records and reports
          </p>
        </Link>

        {/* PAYROLL */}

        <Link
          href={`/superadmin/companies/${company.companyId}/payroll`}
          className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
        >
          <h2 className="text-xl font-semibold text-white">
            💰 Payroll
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Salary and payroll management
          </p>
        </Link>

        {/* LEAVE */}

        <Link
          href={`/superadmin/companies/${company.companyId}/leave`}
          className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
        >
          <h2 className="text-xl font-semibold text-white">
            🏖 Leave
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Leave management
          </p>
        </Link>

        {/* SETTINGS */}

        <Link
          href={`/superadmin/companies/edit/${company.companyId}`}
          className="rounded-2xl bg-slate-900 p-6 transition hover:bg-slate-800"
        >
          <h2 className="text-xl font-semibold text-white">
            ⚙ Settings
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Company settings
          </p>
        </Link>

      </div>

    </div>
  );
}