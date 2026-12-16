"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  getCompany,
  updateCompany,
} from "@/services/companyService";

import { Company } from "@/types/company";

export default function EditCompanyPage() {
  const params = useParams();
  const router = useRouter();

  const companyId =
    params.companyId as string;

  const [company, setCompany] =
    useState<Company | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  /*
   * =====================================================
   * LOGO FILE
   * =====================================================
   */

  const [logoFile, setLogoFile] =
    useState<File | null>(null);

  const [logoPreview, setLogoPreview] =
    useState("");

  const [uploadingLogo, setUploadingLogo] =
    useState(false);

  /*
   * =====================================================
   * FORM STATE
   * =====================================================
   */

  const [formData, setFormData] =
    useState({
      companyName: "",
      ownerName: "",
      email: "",
      phone: "",
      address: "",
      website: "",
      gstNumber: "",
      logo: "",
      plan: "Free" as
        | "Free"
        | "Basic"
        | "Premium",
      maxEmployees: 0,
      status: "Active" as
        | "Active"
        | "Inactive",
    });

  /*
   * =====================================================
   * LOAD COMPANY
   * =====================================================
   */

  useEffect(() => {
    if (!companyId) {
      return;
    }

    loadCompany();
  }, [companyId]);

  async function loadCompany() {
    try {
      setLoading(true);
      setError("");

      const normalizedCompanyId =
        companyId
          .trim()
          .toUpperCase();

      const data =
        await getCompany(
          normalizedCompanyId
        );

      if (!data) {
        setError(
          "Company not found."
        );

        setCompany(null);

        return;
      }

      setCompany(data);

      setFormData({
        companyName:
          data.companyName || "",

        ownerName:
          data.ownerName || "",

        email:
          data.email || "",

        phone:
          data.phone || "",

        address:
          data.address || "",

        website:
          data.website || "",

        gstNumber:
          data.gstNumber || "",

        logo:
          data.logo || "",

        plan:
          data.plan || "Free",

        maxEmployees:
          Number(
            data.maxEmployees || 0
          ),

        status:
          data.status || "Active",
      });

      /*
       * Existing logo preview
       */

      setLogoPreview(
        data.logo || ""
      );
    } catch (error) {
      console.error(
        "Failed to load company:",
        error
      );

      setError(
        "Failed to load company details."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * =====================================================
   * HANDLE INPUT
   * =====================================================
   */

  function handleChange(
    field: string,
    value: string
  ) {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  /*
   * =====================================================
   * HANDLE LOGO SELECT
   * =====================================================
   */

  function handleLogoChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    setError("");
    setSuccess("");

    /*
     * Allowed image types
     */

    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (
      !allowedTypes.includes(
        file.type
      )
    ) {
      setError(
        "Only JPG, PNG and WEBP images are allowed."
      );

      event.target.value = "";

      return;
    }

    /*
     * Maximum 5 MB
     */

    if (
      file.size >
      5 * 1024 * 1024
    ) {
      setError(
        "Logo size must be less than 5 MB."
      );

      event.target.value = "";

      return;
    }

    /*
     * Save file
     */

    setLogoFile(file);

    /*
     * Local preview
     */

    const previewUrl =
      URL.createObjectURL(file);

    setLogoPreview(
      previewUrl
    );
  }

  /*
   * =====================================================
   * UPLOAD LOGO TO CLOUDINARY
   * =====================================================
   */

  async function uploadLogo(): Promise<string> {
    if (!logoFile) {
      return formData.logo;
    }

    if (!company?.companyId) {
      throw new Error(
        "Company ID is missing."
      );
    }

    try {
      setUploadingLogo(true);

      const uploadFormData =
        new FormData();

      uploadFormData.append(
        "file",
        logoFile
      );

      uploadFormData.append(
        "companyId",
        company.companyId
      );

      const response =
        await fetch(
          "/api/upload/company-logo",
          {
            method: "POST",
            body: uploadFormData,
          }
        );

      const result =
        await response.json();

      if (
        !response.ok ||
        !result?.success ||
        !result?.url
      ) {
        throw new Error(
          result?.message ||
            "Failed to upload company logo."
        );
      }

      return result.url;
    } finally {
      setUploadingLogo(false);
    }
  }

  /*
   * =====================================================
   * SAVE COMPANY
   * =====================================================
   */

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!company?.id) {
      setError(
        "Company document ID is missing."
      );

      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      /*
       * =================================================
       * VALIDATION
       * =================================================
       */

      if (
        !formData.companyName.trim()
      ) {
        throw new Error(
          "Company name is required."
        );
      }

      if (
        !formData.ownerName.trim()
      ) {
        throw new Error(
          "Owner name is required."
        );
      }

      if (
        !formData.email.trim()
      ) {
        throw new Error(
          "Email is required."
        );
      }

      const maxEmployees =
        Number(
          formData.maxEmployees
        );

      if (
        !Number.isFinite(
          maxEmployees
        ) ||
        maxEmployees < 0
      ) {
        throw new Error(
          "Maximum employees must be a valid number."
        );
      }

      /*
       * =================================================
       * LOGO
       * =================================================
       *
       * Agar new logo select hua hai:
       * Cloudinary par upload karo.
       *
       * Agar new logo select nahi hua:
       * existing logo URL hi rakho.
       */

      let logoURL =
        formData.logo;

      if (logoFile) {
        logoURL =
          await uploadLogo();
      }

      /*
       * =================================================
       * UPDATE FIRESTORE
       * =================================================
       *
       * Company ID intentionally update nahi kar rahe.
       */

      await updateCompany(
        company.id,
        {
          companyName:
            formData.companyName.trim(),

          ownerName:
            formData.ownerName.trim(),

          email:
            formData.email.trim(),

          phone:
            formData.phone.trim(),

          address:
            formData.address.trim(),

          website:
            formData.website.trim(),

          gstNumber:
            formData.gstNumber.trim(),

          logo:
            logoURL,

          plan:
            formData.plan,

          maxEmployees,

          status:
            formData.status,
        }
      );

      /*
       * =================================================
       * SUCCESS
       * =================================================
       */

      setSuccess(
        "Company updated successfully."
      );

      /*
       * Update local state
       */

      setFormData(
        (previous) => ({
          ...previous,
          logo: logoURL,
        })
      );

      setLogoPreview(
        logoURL
      );

      setLogoFile(null);

      /*
       * Reload company
       */

      const updatedCompany =
        await getCompany(
          company.companyId
        );

      if (updatedCompany) {
        setCompany(
          updatedCompany
        );
      }

      /*
       * Go back after 1 second
       */

      setTimeout(() => {
        router.push(
          `/superadmin/companies/${company.companyId}`
        );
      }, 1000);
    } catch (error: any) {
      console.error(
        "Failed to update company:",
        error
      );

      setError(
        error?.message ||
          "Failed to update company."
      );
    } finally {
      setSaving(false);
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
          Company ID:{" "}
          {companyId}
        </p>

        {error && (
          <p className="mt-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <Link
          href="/superadmin/companies"
          className="mt-6 inline-block rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white hover:bg-cyan-700"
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
    <div className="mx-auto max-w-5xl space-y-6">

      {/* ================================================= */}
      {/* HEADER */}
      {/* ================================================= */}

      <div className="rounded-2xl bg-slate-900 p-6">

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>

            <p className="text-sm text-slate-400">
              Company Settings
            </p>

            <h1 className="mt-1 text-3xl font-bold text-white">
              Edit Company
            </h1>

            <p className="mt-2 text-cyan-400">
              Company ID:{" "}
              <span className="font-semibold">
                {company.companyId}
              </span>
            </p>

          </div>

          <Link
            href={`/superadmin/companies/${company.companyId}`}
            className="w-fit rounded-xl bg-slate-700 px-5 py-3 font-semibold text-white transition hover:bg-slate-600"
          >
            ← Back
          </Link>

        </div>

      </div>

      {/* ================================================= */}
      {/* FORM */}
      {/* ================================================= */}

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >

        {/* ================================================= */}
        {/* BASIC INFORMATION */}
        {/* ================================================= */}

        <div className="rounded-2xl bg-slate-900 p-6">

          <h2 className="text-xl font-semibold text-white">
            Basic Information
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Update the basic company information.
          </p>

          <div className="mt-6 grid gap-5 md:grid-cols-2">

            {/* COMPANY ID */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Company ID
              </label>

              <input
                type="text"
                value={
                  company.companyId
                }
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-slate-400 outline-none"
              />

              <p className="mt-1 text-xs text-slate-500">
                Company ID cannot be changed.
              </p>

            </div>

            {/* COMPANY NAME */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Company Name
              </label>

              <input
                type="text"
                value={
                  formData.companyName
                }
                onChange={(event) =>
                  handleChange(
                    "companyName",
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                placeholder="Company name"
              />

            </div>

            {/* OWNER */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Owner Name
              </label>

              <input
                type="text"
                value={
                  formData.ownerName
                }
                onChange={(event) =>
                  handleChange(
                    "ownerName",
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                placeholder="Owner name"
              />

            </div>

            {/* EMAIL */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Email
              </label>

              <input
                type="email"
                value={
                  formData.email
                }
                onChange={(event) =>
                  handleChange(
                    "email",
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                placeholder="company@example.com"
              />

            </div>

            {/* PHONE */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Phone
              </label>

              <input
                type="text"
                value={
                  formData.phone
                }
                onChange={(event) =>
                  handleChange(
                    "phone",
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                placeholder="Phone number"
              />

            </div>

            {/* GST */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                GST Number
              </label>

              <input
                type="text"
                value={
                  formData.gstNumber
                }
                onChange={(event) =>
                  handleChange(
                    "gstNumber",
                    event.target.value
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
                placeholder="GST number"
              />

            </div>

          </div>

          {/* ADDRESS */}

          <div className="mt-5">

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Address
            </label>

            <textarea
              value={
                formData.address
              }
              onChange={(event) =>
                handleChange(
                  "address",
                  event.target.value
                )
              }
              rows={4}
              className="w-full resize-none rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              placeholder="Company address"
            />

          </div>

          {/* WEBSITE */}

          <div className="mt-5">

            <label className="mb-2 block text-sm font-medium text-slate-300">
              Website
            </label>

            <input
              type="text"
              value={
                formData.website
              }
              onChange={(event) =>
                handleChange(
                  "website",
                  event.target.value
                )
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              placeholder="https://example.com"
            />

          </div>

        </div>

        {/* ================================================= */}
        {/* COMPANY SETTINGS */}
        {/* ================================================= */}

        <div className="rounded-2xl bg-slate-900 p-6">

          <h2 className="text-xl font-semibold text-white">
            Company Settings
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Manage company plan, employee limit and status.
          </p>

          <div className="mt-6 grid gap-5 md:grid-cols-3">

            {/* PLAN */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Plan
              </label>

              <select
                value={
                  formData.plan
                }
                onChange={(event) =>
                  setFormData(
                    (previous) => ({
                      ...previous,
                      plan:
                        event.target
                          .value as
                          | "Free"
                          | "Basic"
                          | "Premium",
                    })
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              >

                <option value="Free">
                  Free
                </option>

                <option value="Basic">
                  Basic
                </option>

                <option value="Premium">
                  Premium
                </option>

              </select>

            </div>

            {/* MAX EMPLOYEES */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Maximum Employees
              </label>

              <input
                type="number"
                min="0"
                value={
                  formData.maxEmployees
                }
                onChange={(event) =>
                  setFormData(
                    (previous) => ({
                      ...previous,
                      maxEmployees:
                        Number(
                          event.target
                            .value
                        ),
                    })
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              />

              <p className="mt-1 text-xs text-slate-500">
                Current employees:{" "}
                {company.employeeCount ||
                  0}
              </p>

            </div>

            {/* STATUS */}

            <div>

              <label className="mb-2 block text-sm font-medium text-slate-300">
                Status
              </label>

              <select
                value={
                  formData.status
                }
                onChange={(event) =>
                  setFormData(
                    (previous) => ({
                      ...previous,
                      status:
                        event.target
                          .value as
                          | "Active"
                          | "Inactive",
                    })
                  )
                }
                className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none transition focus:border-cyan-500"
              >

                <option value="Active">
                  Active
                </option>

                <option value="Inactive">
                  Inactive
                </option>

              </select>

            </div>

          </div>

        </div>

        {/* ================================================= */}
        {/* COMPANY LOGO */}
        {/* ================================================= */}

        <div className="rounded-2xl bg-slate-900 p-6">

          <h2 className="text-xl font-semibold text-white">
            Company Logo
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Upload a new company logo using Cloudinary.
          </p>

          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-center">

            {/* LOGO PREVIEW */}

            <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-800">

              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Company Logo"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="text-center">

                  <div className="text-3xl">
                    🏢
                  </div>

                  <p className="mt-1 text-xs text-slate-500">
                    No Logo
                  </p>

                </div>
              )}

            </div>

            {/* UPLOAD */}

            <div className="flex-1">

              <label
                htmlFor="company-logo"
                className="inline-flex cursor-pointer items-center rounded-xl bg-cyan-600 px-5 py-3 font-semibold text-white transition hover:bg-cyan-700"
              >
                📷

                <span className="ml-2">
                  {logoFile
                    ? "Change Selected Logo"
                    : "Upload Logo"}
                </span>
              </label>

              <input
                id="company-logo"
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp"
                className="hidden"
                onChange={
                  handleLogoChange
                }
                disabled={
                  saving ||
                  uploadingLogo
                }
              />

              <p className="mt-3 text-sm text-slate-400">
                PNG, JPG, JPEG or WEBP
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Maximum file size: 5 MB
              </p>

              {logoFile && (
                <p className="mt-3 text-sm text-cyan-400">
                  Selected:{" "}
                  {logoFile.name}
                </p>
              )}

            </div>

          </div>

        </div>

        {/* ================================================= */}
        {/* ERROR */}
        {/* ================================================= */}

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* ================================================= */}
        {/* SUCCESS */}
        {/* ================================================= */}

        {success && (
          <div className="rounded-xl border border-green-500/30 bg-green-500/10 px-5 py-4 text-sm text-green-400">
            {success}
          </div>
        )}

        {/* ================================================= */}
        {/* ACTIONS */}
        {/* ================================================= */}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">

          <Link
            href={`/superadmin/companies/${company.companyId}`}
            className="rounded-xl bg-slate-700 px-6 py-3 text-center font-semibold text-white transition hover:bg-slate-600"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={
              saving ||
              uploadingLogo
            }
            className="rounded-xl bg-cyan-600 px-6 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploadingLogo
              ? "Uploading Logo..."
              : saving
              ? "Saving..."
              : "Save Changes"}
          </button>

        </div>

      </form>

    </div>
  );
}