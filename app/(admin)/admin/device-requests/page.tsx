"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Smartphone,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

type DeviceRequest = {
  id: string;
  uid: string;
  companyId: string;
  employeeId?: string;
  requestedKeyId: string;
  status: "Pending" | "Approved" | "Rejected";
  requestedAt: string | null;
  approvedAt?: string;
  rejectedAt?: string;
};

export default function DeviceRequestsPage() {
  const { user, employee, loading: authLoading } = useAuth();

  const [requests, setRequests] = useState<DeviceRequest[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("Pending");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadRequests = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError("");

      const token = await user.getIdToken();

      const response = await fetch("/api/admin/device-requests", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      });

      const responseText = await response.text();

console.log("Device API Status:", response.status);
console.log("Device API Response:", responseText);

let data: any;

try {
  data = JSON.parse(responseText);
} catch {
  throw new Error(
    `API returned HTML instead of JSON. Status: ${response.status}`
  );
}

      if (!response.ok) {
        throw new Error(data.error || "Unable to load device requests");
      }

      setRequests(data.requests || []);
    } catch (err: any) {
      console.error("Load Device Requests:", err);
      setError(err.message || "Unable to load requests");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && user && employee?.role === "admin") {
      loadRequests();
    }
  }, [authLoading, user, employee, loadRequests]);

  async function handleAction(
    requestId: string,
    action: "approve" | "reject"
  ) {
    const confirmed = window.confirm(
      action === "approve"
        ? "Approve this device? The employee's previous device will be revoked."
        : "Are you sure you want to reject this device request?"
    );

    if (!confirmed || !user) return;

    try {
      setProcessingId(requestId);
      setMessage("");
      setError("");

      const token = await user.getIdToken();

      const response = await fetch("/api/admin/device-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          requestId,
          action,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Action failed");
      }

      setMessage(
        action === "approve"
          ? "Device approved successfully. Previous device has been revoked."
          : "Device request rejected successfully."
      );

      await loadRequests();
    } catch (err: any) {
      console.error("Device Request Action:", err);
      setError(err.message || "Unable to process request");
    } finally {
      setProcessingId(null);
    }
  }

  const filteredRequests = requests.filter((request) => {
    const matchesStatus =
      filter === "All" || request.status === filter;

    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      request.employeeId?.toLowerCase().includes(searchText) ||
      request.uid.toLowerCase().includes(searchText) ||
      request.id.toLowerCase().includes(searchText);

    return matchesStatus && matchesSearch;
  });

  const pendingCount = requests.filter(
    (request) => request.status === "Pending"
  ).length;

  if (authLoading) {
    return (
      <div className="p-8 text-center text-slate-400">
        Loading...
      </div>
    );
  }

  if (!employee?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-8 text-center text-slate-400">
        Company information not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Device Requests
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Review and approve employee device change requests.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRequests}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:opacity-50"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary */}

      <div className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Total Requests
            </p>
            <Smartphone className="text-cyan-400" size={22} />
          </div>

          <p className="mt-3 text-3xl font-bold text-white">
            {requests.length}
          </p>
        </div>

        <div className="rounded-2xl border border-yellow-500/20 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Pending Requests
            </p>
            <Clock className="text-yellow-400" size={22} />
          </div>

          <p className="mt-3 text-3xl font-bold text-yellow-400">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-green-500/20 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Approved Requests
            </p>
            <ShieldCheck className="text-green-400" size={22} />
          </div>

          <p className="mt-3 text-3xl font-bold text-green-400">
            {requests.filter((r) => r.status === "Approved").length}
          </p>
        </div>

      </div>

      {/* Messages */}

      {message && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-400">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Search and Filters */}

      <div className="space-y-4 rounded-2xl bg-slate-900 p-5">

        <div className="relative">
          <Search
            size={18}
            className="absolute left-3 top-3 text-slate-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Employee ID or UID..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-white outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {["Pending", "Approved", "Rejected", "All"].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                filter === status
                  ? "bg-cyan-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {status}
            </button>
          ))}
        </div>

      </div>

      {/* Requests */}

      <div className="overflow-hidden rounded-2xl bg-slate-900">

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Loading device requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-10 text-center">
            <Smartphone
              size={40}
              className="mx-auto text-slate-600"
            />

            <p className="mt-4 text-lg font-semibold text-white">
              No Device Requests Found
            </p>

            <p className="mt-2 text-sm text-slate-400">
              There are no requests matching your selection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">

              <thead className="border-b border-slate-700 bg-slate-800">
                <tr>
                  <th className="px-5 py-4 text-sm text-slate-300">
                    Employee ID
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Employee UID
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Requested On
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Status
                  </th>

                  <th className="px-5 py-4 text-sm text-slate-300">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredRequests.map((request) => (
                  <tr
                    key={request.id}
                    className="border-b border-slate-800 transition hover:bg-slate-800/60"
                  >
                    <td className="px-5 py-4 font-medium text-white">
                      {request.employeeId || "-"}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-400">
                      <span className="break-all">
                        {request.uid}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-300">
                      {request.requestedAt
                        ? new Date(request.requestedAt).toLocaleString("en-IN")
                        : "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          request.status === "Pending"
                            ? "bg-yellow-500/20 text-yellow-400"
                            : request.status === "Approved"
                            ? "bg-green-500/20 text-green-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {request.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {request.status === "Pending" ? (
                        <div className="flex gap-2">

                          <button
                            type="button"
                            disabled={processingId === request.id}
                            onClick={() =>
                              handleAction(request.id, "approve")
                            }
                            title="Approve Device"
                            className="flex items-center gap-1 rounded-lg bg-green-600/20 px-3 py-2 text-xs font-semibold text-green-400 transition hover:bg-green-600 hover:text-white disabled:opacity-50"
                          >
                            <CheckCircle size={16} />
                            Approve
                          </button>

                          <button
                            type="button"
                            disabled={processingId === request.id}
                            onClick={() =>
                              handleAction(request.id, "reject")
                            }
                            title="Reject Device"
                            className="flex items-center gap-1 rounded-lg bg-red-600/20 px-3 py-2 text-xs font-semibold text-red-400 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                          >
                            <XCircle size={16} />
                            Reject
                          </button>

                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Processed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>

    </div>
  );
}