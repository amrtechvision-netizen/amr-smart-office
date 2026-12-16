"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Search,
  Users,
  XCircle,
} from "lucide-react";

import {
  getAllLeaveBalances,
  getAllLeaveRequests,
  getAllLeaveTypes,
} from "@/services/leaveService";

import {
  LeaveBalance,
  LeaveRequest,
  LeaveType,
} from "@/types/leave";

import {
  getCompanies,
} from "@/services/companyService";

import {
  Company,
} from "@/types/company";

export default function SuperAdminLeavePage() {
  const [companies, setCompanies] =
    useState<Company[]>([]);

  const [leaveTypes, setLeaveTypes] =
    useState<LeaveType[]>([]);

  const [leaveBalances, setLeaveBalances] =
    useState<LeaveBalance[]>([]);

  const [leaveRequests, setLeaveRequests] =
    useState<LeaveRequest[]>([]);

  const [selectedCompany, setSelectedCompany] =
    useState("");

  const [selectedStatus, setSelectedStatus] =
    useState("All");

  const [search, setSearch] =
    useState("");

  const [activeTab, setActiveTab] =
    useState<
      "overview" |
      "requests" |
      "balances" |
      "types"
    >("overview");

  const [loading, setLoading] =
    useState(true);

  const currentYear =
    new Date().getFullYear();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);

      const [
        companyData,
        typeData,
        balanceData,
        requestData,
      ] = await Promise.all([
        getCompanies(),
        getAllLeaveTypes(),
        getAllLeaveBalances(
          currentYear
        ),
        getAllLeaveRequests(),
      ]);

      setCompanies(companyData);
      setLeaveTypes(typeData);
      setLeaveBalances(balanceData);
      setLeaveRequests(requestData);
    } catch (error) {
      console.error(
        "Failed to load super admin leave data:",
        error
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredRequests =
    useMemo(() => {
      return leaveRequests.filter(
        (request) => {
          const matchesCompany =
            !selectedCompany ||
            request.companyId ===
              selectedCompany;

          const matchesStatus =
            selectedStatus === "All" ||
            request.status ===
              selectedStatus;

          const searchValue =
            search
              .trim()
              .toLowerCase();

          const matchesSearch =
            !searchValue ||
            request.employeeName
              ?.toLowerCase()
              .includes(searchValue) ||
            request.employeeCode
              ?.toLowerCase()
              .includes(searchValue) ||
            request.leaveTypeName
              ?.toLowerCase()
              .includes(searchValue);

          return (
            matchesCompany &&
            matchesStatus &&
            matchesSearch
          );
        }
      );
    }, [
      leaveRequests,
      selectedCompany,
      selectedStatus,
      search,
    ]);

  const filteredBalances =
    useMemo(() => {
      return leaveBalances.filter(
        (balance) => {
          const matchesCompany =
            !selectedCompany ||
            balance.companyId ===
              selectedCompany;

          const searchValue =
            search
              .trim()
              .toLowerCase();

          const matchesSearch =
            !searchValue ||
            balance.employeeId
              ?.toLowerCase()
              .includes(searchValue) ||
            balance.leaveTypeName
              ?.toLowerCase()
              .includes(searchValue) ||
            balance.leaveTypeCode
              ?.toLowerCase()
              .includes(searchValue);

          return (
            matchesCompany &&
            matchesSearch
          );
        }
      );
    }, [
      leaveBalances,
      selectedCompany,
      search,
    ]);

  const filteredTypes =
    useMemo(() => {
      return leaveTypes.filter(
        (leaveType) => {
          return (
            !selectedCompany ||
            leaveType.companyId ===
              selectedCompany
          );
        }
      );
    }, [
      leaveTypes,
      selectedCompany,
    ]);

  const pendingCount =
    filteredRequests.filter(
      (request) =>
        request.status === "Pending"
    ).length;

  const approvedCount =
    filteredRequests.filter(
      (request) =>
        request.status === "Approved"
    ).length;

  const rejectedCount =
    filteredRequests.filter(
      (request) =>
        request.status === "Rejected"
    ).length;

  const totalEmployees =
    new Set(
      filteredBalances.map(
        (balance) =>
          `${balance.companyId}-${balance.employeeId}`
      )
    ).size;

  function getCompanyName(
    companyId: string
  ) {
    const company =
      companies.find(
        (item) =>
          item.companyId ===
          companyId
      );

    return (
      company?.companyName ||
      companyId
    );
  }

  function getStatusClass(
    status: LeaveRequest["status"]
  ) {
    if (status === "Approved") {
      return "bg-green-500/20 text-green-400";
    }

    if (status === "Rejected") {
      return "bg-red-500/20 text-red-400";
    }

    if (status === "Cancelled") {
      return "bg-slate-700 text-slate-400";
    }

    return "bg-yellow-500/20 text-yellow-400";
  }

  if (loading) {
    return (
      <div className="rounded-2xl bg-slate-900 p-10 text-center">
        <p className="text-slate-400">
          Loading Leave Management...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div>
        <h1 className="text-3xl font-bold text-white">
          Leave Management
        </h1>

        <p className="mt-1 text-sm text-slate-400">
          Super Admin overview of leave management
          across all companies
        </p>
      </div>

      {/* FILTERS */}

      <div className="rounded-2xl bg-slate-900 p-5">

        <div className="grid gap-4 md:grid-cols-3">

          {/* COMPANY */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Company
            </label>

            <select
              value={selectedCompany}
              onChange={(event) =>
                setSelectedCompany(
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
            >
              <option value="">
                All Companies
              </option>

              {companies.map(
                (company) => (
                  <option
                    key={company.id}
                    value={
                      company.companyId
                    }
                  >
                    {company.companyName}
                  </option>
                )
              )}
            </select>
          </div>

          {/* STATUS */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Request Status
            </label>

            <select
              value={selectedStatus}
              onChange={(event) =>
                setSelectedStatus(
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-500"
            >
              <option value="All">
                All Status
              </option>

              <option value="Pending">
                Pending
              </option>

              <option value="Approved">
                Approved
              </option>

              <option value="Rejected">
                Rejected
              </option>

              <option value="Cancelled">
                Cancelled
              </option>
            </select>
          </div>

          {/* SEARCH */}

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Search
            </label>

            <div className="relative">

              <Search
                size={18}
                className="absolute left-3 top-3 text-slate-500"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Employee / Leave Type..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-cyan-500"
              />

            </div>
          </div>

        </div>

      </div>

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

        <SummaryCard
          title="Companies"
          value={
            selectedCompany
              ? 1
              : companies.length
          }
          icon={
            <Users size={20} />
          }
        />

        <SummaryCard
          title="Employees"
          value={totalEmployees}
          icon={
            <Users size={20} />
          }
        />

        <SummaryCard
          title="Pending"
          value={pendingCount}
          icon={
            <Clock3 size={20} />
          }
        />

        <SummaryCard
          title="Approved"
          value={approvedCount}
          icon={
            <CheckCircle2 size={20} />
          }
        />

        <SummaryCard
          title="Rejected"
          value={rejectedCount}
          icon={
            <XCircle size={20} />
          }
        />

      </div>

      {/* TABS */}

      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-900 p-2">

        <TabButton
          active={
            activeTab === "overview"
          }
          onClick={() =>
            setActiveTab("overview")
          }
        >
          Overview
        </TabButton>

        <TabButton
          active={
            activeTab === "requests"
          }
          onClick={() =>
            setActiveTab("requests")
          }
        >
          Leave Requests
        </TabButton>

        <TabButton
          active={
            activeTab === "balances"
          }
          onClick={() =>
            setActiveTab("balances")
          }
        >
          Leave Balances
        </TabButton>

        <TabButton
          active={
            activeTab === "types"
          }
          onClick={() =>
            setActiveTab("types")
          }
        >
          Leave Types
        </TabButton>

      </div>

      {/* OVERVIEW */}

      {activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-2">

          <div className="rounded-2xl bg-slate-900 p-6">

            <h2 className="text-xl font-bold text-white">
              Leave Requests
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Current request summary
            </p>

            <div className="mt-6 space-y-4">

              <OverviewRow
                label="Pending"
                value={pendingCount}
              />

              <OverviewRow
                label="Approved"
                value={approvedCount}
              />

              <OverviewRow
                label="Rejected"
                value={rejectedCount}
              />

              <OverviewRow
                label="Total"
                value={
                  filteredRequests.length
                }
              />

            </div>

          </div>

          <div className="rounded-2xl bg-slate-900 p-6">

            <h2 className="text-xl font-bold text-white">
              Leave Balance
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Allocated leave for{" "}
              {currentYear}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">

              <BalanceStat
                label="Allocated"
                value={filteredBalances.reduce(
                  (
                    total,
                    item
                  ) =>
                    total +
                    Number(
                      item.allocatedDays ||
                        0
                    ),
                  0
                )}
              />

              <BalanceStat
                label="Used"
                value={filteredBalances.reduce(
                  (
                    total,
                    item
                  ) =>
                    total +
                    Number(
                      item.usedDays ||
                        0
                    ),
                  0
                )}
              />

              <BalanceStat
                label="Remaining"
                value={filteredBalances.reduce(
                  (
                    total,
                    item
                  ) =>
                    total +
                    Number(
                      item.remainingDays ||
                        0
                    ),
                  0
                )}
              />

            </div>

          </div>

        </div>
      )}

      {/* REQUESTS */}

      {activeTab === "requests" && (
        <div className="overflow-hidden rounded-2xl bg-slate-900">

          {filteredRequests.length ===
          0 ? (
            <div className="p-10 text-center text-slate-400">
              No leave requests found.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                <thead className="border-b border-slate-700 bg-slate-800">

                  <tr>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Company
                    </th>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Employee
                    </th>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Leave Type
                    </th>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Period
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Days
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredRequests.map(
                    (request) => (
                      <tr
                        key={request.id}
                        className="border-b border-slate-800 hover:bg-slate-800/50"
                      >

                        <td className="p-4">

                          <p className="font-medium text-white">
                            {getCompanyName(
                              request.companyId
                            )}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              request.companyId
                            }
                          </p>

                        </td>

                        <td className="p-4">

                          <p className="font-medium text-white">
                            {
                              request.employeeName
                            }
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              request.employeeCode ||
                              request.employeeId
                            }
                          </p>

                        </td>

                        <td className="p-4">

                          <p className="text-white">
                            {
                              request.leaveTypeName
                            }
                          </p>

                          <p className="mt-1 text-xs text-cyan-400">
                            {
                              request.leaveTypeCode
                            }
                          </p>

                        </td>

                        <td className="p-4 text-sm text-slate-300">

                          {
                            request.startDate
                          }

                          <span className="mx-2 text-slate-600">
                            →
                          </span>

                          {
                            request.endDate
                          }

                        </td>

                        <td className="p-4 text-center font-semibold text-white">
                          {
                            request.totalDays
                          }
                        </td>

                        <td className="p-4 text-center">

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(
                              request.status
                            )}`}
                          >
                            {
                              request.status
                            }
                          </span>

                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>
      )}

      {/* BALANCES */}

      {activeTab === "balances" && (
        <div className="overflow-hidden rounded-2xl bg-slate-900">

          {filteredBalances.length ===
          0 ? (
            <div className="p-10 text-center text-slate-400">
              No leave balances found.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                <thead className="border-b border-slate-700 bg-slate-800">

                  <tr>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Company
                    </th>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Employee ID
                    </th>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Leave Type
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Allocated
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Used
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Remaining
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredBalances.map(
                    (balance) => (
                      <tr
                        key={balance.id}
                        className="border-b border-slate-800 hover:bg-slate-800/50"
                      >

                        <td className="p-4">

                          <p className="font-medium text-white">
                            {getCompanyName(
                              balance.companyId
                            )}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              balance.companyId
                            }
                          </p>

                        </td>

                        <td className="p-4 text-slate-300">
                          {
                            balance.employeeId
                          }
                        </td>

                        <td className="p-4">

                          <p className="font-medium text-white">
                            {
                              balance.leaveTypeName
                            }
                          </p>

                          <p className="mt-1 text-xs text-cyan-400">
                            {
                              balance.leaveTypeCode
                            }
                          </p>

                        </td>

                        <td className="p-4 text-center font-semibold text-white">
                          {
                            balance.allocatedDays
                          }
                        </td>

                        <td className="p-4 text-center font-semibold text-yellow-400">
                          {
                            balance.usedDays
                          }
                        </td>

                        <td className="p-4 text-center font-semibold text-green-400">
                          {
                            balance.remainingDays
                          }
                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>
      )}

      {/* TYPES */}

      {activeTab === "types" && (
        <div className="overflow-hidden rounded-2xl bg-slate-900">

          {filteredTypes.length ===
          0 ? (
            <div className="p-10 text-center text-slate-400">
              No leave types found.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full">

                <thead className="border-b border-slate-700 bg-slate-800">

                  <tr>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Company
                    </th>

                    <th className="p-4 text-left text-sm text-slate-300">
                      Leave Type
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Code
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Days
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Carry Forward
                    </th>

                    <th className="p-4 text-center text-sm text-slate-300">
                      Status
                    </th>

                  </tr>

                </thead>

                <tbody>

                  {filteredTypes.map(
                    (leaveType) => (
                      <tr
                        key={leaveType.id}
                        className="border-b border-slate-800 hover:bg-slate-800/50"
                      >

                        <td className="p-4">

                          <p className="font-medium text-white">
                            {getCompanyName(
                              leaveType.companyId
                            )}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              leaveType.companyId
                            }
                          </p>

                        </td>

                        <td className="p-4 font-medium text-white">
                          {
                            leaveType.name
                          }
                        </td>

                        <td className="p-4 text-center text-cyan-400">
                          {
                            leaveType.code
                          }
                        </td>

                        <td className="p-4 text-center text-white">
                          {
                            leaveType.days
                          }
                        </td>

                        <td className="p-4 text-center">

                          {leaveType.carryForward
                            ? "Yes"
                            : "No"}

                        </td>

                        <td className="p-4 text-center">

                          <span
                            className={`rounded-full px-3 py-1 text-xs ${
                              leaveType.status ===
                              "Active"
                                ? "bg-green-500/20 text-green-400"
                                : "bg-red-500/20 text-red-400"
                            }`}
                          >
                            {
                              leaveType.status
                            }
                          </span>

                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </div>
      )}

    </div>
  );
}

/**
 * =========================================================
 * SUMMARY CARD
 * =========================================================
 */

function SummaryCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-5">

      <div className="flex items-center justify-between">

        <div>

          <p className="text-sm text-slate-400">
            {title}
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {value}
          </p>

        </div>

        <div className="rounded-xl bg-cyan-500/10 p-3 text-cyan-400">
          {icon}
        </div>

      </div>

    </div>
  );
}

/**
 * =========================================================
 * TAB BUTTON
 * =========================================================
 */

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl px-5 py-3 text-sm font-medium transition ${
        active
          ? "bg-cyan-600 text-white"
          : "text-slate-400 hover:bg-slate-800 hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * =========================================================
 * OVERVIEW ROW
 * =========================================================
 */

function OverviewRow({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl bg-slate-950 px-4 py-3">

      <span className="text-sm text-slate-400">
        {label}
      </span>

      <span className="font-bold text-white">
        {value}
      </span>

    </div>
  );
}

/**
 * =========================================================
 * BALANCE STAT
 * =========================================================
 */

function BalanceStat({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-slate-950 p-4 text-center">

      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-xl font-bold text-white">
        {value}
      </p>

    </div>
  );
}