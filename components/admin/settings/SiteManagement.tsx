"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  getCompanySites,
  createSite,
  updateSite,
  deleteSite,
} from "@/services/siteService";

const SiteMap = dynamic(
  () => import("./SiteMap"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[400px] items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
        Loading map...
      </div>
    ),
  }
);

export default function SiteManagement() {
  const { employee: admin } = useAuth();

  const [sites, setSites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] =
    useState(false);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [siteName, setSiteName] =
    useState("");

  const [address, setAddress] =
    useState("");

  const [latitude, setLatitude] =
    useState(28.6139);

  const [longitude, setLongitude] =
    useState(77.209);

  const [search, setSearch] =
    useState("");

  const [searching, setSearching] =
    useState(false);

  useEffect(() => {
    if (!admin?.companyId) return;

    loadSites();
  }, [admin?.companyId]);

  async function loadSites() {
    if (!admin?.companyId) return;

    try {
      setLoading(true);

      const data =
        await getCompanySites(
          admin.companyId
        );

      setSites(data);
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to load sites"
      );
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setSiteName("");
    setAddress("");

    setLatitude(28.6139);
    setLongitude(77.209);

    setSearch("");

    setEditingId(null);
    setShowForm(false);
  }

  function handleEdit(site: any) {
    setEditingId(site.id);

    setSiteName(
      site.siteName || ""
    );

    setAddress(
      site.address || ""
    );

    setLatitude(
      Number(site.latitude)
    );

    setLongitude(
      Number(site.longitude)
    );

    setShowForm(true);
  }

  async function searchLocation() {
    if (!search.trim()) {
      toast.error(
        "Enter a location to search"
      );

      return;
    }

    try {
      setSearching(true);

      const response =
        await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
            search
          )}`,
          {
            headers: {
              Accept:
                "application/json",
            },
          }
        );

      if (!response.ok) {
        throw new Error(
          "Location search failed"
        );
      }

      const results =
        await response.json();

      if (!results.length) {
        toast.error(
          "Location not found"
        );

        return;
      }

      const result =
        results[0];

      const lat =
        Number(result.lat);

      const lon =
        Number(result.lon);

      setLatitude(lat);
      setLongitude(lon);

      setAddress(
        result.display_name
      );

      toast.success(
        "Location found"
      );
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to search location"
      );
    } finally {
      setSearching(false);
    }
  }

  function handleMapLocationChange(
    lat: number,
    lng: number
  ) {
    setLatitude(lat);
    setLongitude(lng);
  }

  async function handleSubmit(
    e: React.FormEvent
  ) {
    e.preventDefault();

    if (!admin?.companyId) {
      toast.error(
        "Company ID missing"
      );

      return;
    }

    if (!siteName.trim()) {
      toast.error(
        "Site name is required"
      );

      return;
    }

    if (!address.trim()) {
      toast.error(
        "Please select a location"
      );

      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        await updateSite(
          editingId,
          {
            siteName:
              siteName.trim(),

            address:
              address.trim(),

            latitude,

            longitude,
          }
        );

        toast.success(
          "Site updated successfully"
        );
      } else {
        await createSite({
          companyId:
            admin.companyId,

          siteName:
            siteName.trim(),

          address:
            address.trim(),

          latitude,

          longitude,
        });

        toast.success(
          "Site created successfully"
        );
      }

      resetForm();

      await loadSites();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to save site"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(
    siteId: string
  ) {
    const confirmed =
      window.confirm(
        "Delete this site?"
      );

    if (!confirmed) return;

    try {
      await deleteSite(siteId);

      toast.success(
        "Site deleted successfully"
      );

      await loadSites();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to delete site"
      );
    }
  }

  async function toggleStatus(
    site: any
  ) {
    try {
      await updateSite(
        site.id,
        {
          status:
            site.status === "Active"
              ? "Inactive"
              : "Active",
        }
      );

      toast.success(
        "Site status updated"
      );

      await loadSites();
    } catch (error) {
      console.error(error);

      toast.error(
        "Failed to update status"
      );
    }
  }

  if (!admin?.companyId) {
    return (
      <div className="rounded-2xl bg-slate-900 p-6 text-red-400">
        Company information not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-3xl font-bold">
            Site Management
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Manage company work locations.
          </p>
        </div>

        <button
          onClick={() =>
            setShowForm(true)
          }
          className="flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 font-semibold hover:bg-cyan-700"
        >
          <Plus size={18} />

          Create Site
        </button>

      </div>

      {/* Form */}

      {showForm && (
        <div className="rounded-2xl bg-slate-900 p-6">

          <div className="mb-6 flex items-center justify-between">

            <div>
              <h2 className="text-xl font-bold">
                {editingId
                  ? "Edit Site"
                  : "Create Site"}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Search and select the exact work location.
              </p>
            </div>

            <button
              onClick={resetForm}
              className="text-slate-400 hover:text-white"
            >
              <X size={22} />
            </button>

          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Site Name */}

            <div>

              <label className="mb-2 block text-sm font-medium">
                Site Name
              </label>

              <input
                value={siteName}
                onChange={(e) =>
                  setSiteName(
                    e.target.value
                  )
                }
                placeholder="Example: Main Office"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
              />

            </div>

            {/* Search */}

            <div>

              <label className="mb-2 block text-sm font-medium">
                Search Location
              </label>

              <div className="flex gap-2">

                <div className="relative flex-1">

                  <MapPin
                    size={18}
                    className="absolute left-3 top-3 text-slate-500"
                  />

                  <input
                    value={search}
                    onChange={(e) =>
                      setSearch(
                        e.target.value
                      )
                    }
                    onKeyDown={(e) => {
                      if (
                        e.key ===
                        "Enter"
                      ) {
                        e.preventDefault();
                        searchLocation();
                      }
                    }}
                    placeholder="Search office address..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 outline-none focus:border-cyan-500"
                  />

                </div>

                <button
                  type="button"
                  onClick={
                    searchLocation
                  }
                  disabled={searching}
                  className="flex items-center gap-2 rounded-xl bg-slate-700 px-5 font-semibold hover:bg-slate-600 disabled:opacity-50"
                >
                  <Search size={18} />

                  {searching
                    ? "Searching..."
                    : "Search"}
                </button>

              </div>

            </div>

            {/* Selected Address */}

            <div>

              <label className="mb-2 block text-sm font-medium">
                Selected Address
              </label>

              <textarea
                value={address}
                onChange={(e) =>
                  setAddress(
                    e.target.value
                  )
                }
                rows={3}
                placeholder="Address will appear here..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 outline-none focus:border-cyan-500"
              />

            </div>

            {/* Map */}

            <div>

              <label className="mb-2 block text-sm font-medium">
                Site Location
              </label>

              <SiteMap
                latitude={latitude}
                longitude={longitude}
                onLocationChange={
                  handleMapLocationChange
                }
              />

              <p className="mt-2 text-xs text-slate-500">
                Search a location, then drag the marker
                or click on the map to adjust the exact
                site location.
              </p>

            </div>

            {/* Coordinates */}

            <div className="grid gap-4 md:grid-cols-2">

              <div className="rounded-xl bg-slate-950 p-4">

                <p className="text-xs text-slate-500">
                  Latitude
                </p>

                <p className="mt-1 font-mono text-sm text-cyan-400">
                  {latitude.toFixed(6)}
                </p>

              </div>

              <div className="rounded-xl bg-slate-950 p-4">

                <p className="text-xs text-slate-500">
                  Longitude
                </p>

                <p className="mt-1 font-mono text-sm text-cyan-400">
                  {longitude.toFixed(6)}
                </p>

              </div>

            </div>

            {/* Radius */}

            <div className="rounded-xl border border-cyan-900 bg-cyan-950/30 p-4">

              <p className="font-semibold text-cyan-400">
                Attendance Geofence
              </p>

              <p className="mt-1 text-sm text-slate-300">
                Employees must be within
                <strong className="mx-1 text-white">
                  100 meters
                </strong>
                of this location to punch in or punch out.
              </p>

            </div>

            {/* Save */}

            <div className="flex gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold hover:bg-cyan-700 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Site"
                  : "Save Site"}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl bg-slate-700 px-6 py-3 font-semibold hover:bg-slate-600"
              >
                Cancel
              </button>

            </div>

          </form>

        </div>
      )}

      {/* Sites */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <h2 className="mb-5 text-xl font-bold">
          Company Sites
        </h2>

        {loading ? (
          <div className="py-10 text-center text-slate-400">
            Loading sites...
          </div>
        ) : sites.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">

            <MapPin
              size={40}
              className="mx-auto text-slate-600"
            />

            <p className="mt-3 text-slate-400">
              No sites created yet.
            </p>

          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">

            {sites.map((site) => (

              <div
                key={site.id}
                className="rounded-2xl border border-slate-800 bg-slate-950 p-5"
              >

                <div className="flex items-start justify-between">

                  <div>

                    <h3 className="text-lg font-bold">
                      {site.siteName}
                    </h3>

                    <p className="mt-2 text-sm text-slate-400">
                      {site.address}
                    </p>

                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs ${
                      site.status ===
                      "Active"
                        ? "bg-green-600"
                        : "bg-red-600"
                    }`}
                  >
                    {site.status}
                  </span>

                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">

                  <div className="rounded-lg bg-slate-900 p-3">

                    <p className="text-xs text-slate-500">
                      Latitude
                    </p>

                    <p className="mt-1 text-xs font-mono text-cyan-400">
                      {Number(
                        site.latitude
                      ).toFixed(6)}
                    </p>

                  </div>

                  <div className="rounded-lg bg-slate-900 p-3">

                    <p className="text-xs text-slate-500">
                      Longitude
                    </p>

                    <p className="mt-1 text-xs font-mono text-cyan-400">
                      {Number(
                        site.longitude
                      ).toFixed(6)}
                    </p>

                  </div>

                </div>

                <div className="mt-4 flex items-center justify-between">

                  <span className="text-sm text-slate-400">
                    Geofence:{" "}
                    <span className="font-semibold text-white">
                      100 meters
                    </span>
                  </span>

                  <div className="flex gap-3">

                    <button
                      onClick={() =>
                        handleEdit(site)
                      }
                      className="text-yellow-400 hover:text-yellow-300"
                      title="Edit"
                    >
                      <Pencil size={18} />
                    </button>

                    <button
                      onClick={() =>
                        toggleStatus(
                          site
                        )
                      }
                      className="text-cyan-400 hover:text-cyan-300"
                    >
                      {site.status ===
                      "Active"
                        ? "Disable"
                        : "Enable"}
                    </button>

                    <button
                      onClick={() =>
                        handleDelete(
                          site.id
                        )
                      }
                      className="text-red-500 hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 size={18} />
                    </button>

                  </div>

                </div>

              </div>

            ))}

          </div>
        )}

      </div>

    </div>
  );
}