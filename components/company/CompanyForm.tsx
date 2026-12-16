"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";

import {
  companySchema,
} from "@/lib/validations/companySchema";

import type {
  CompanyFormInput,
  CompanyFormData,
} from "@/lib/validations/companySchema";

import { createCompany } from "@/services/companyService";

export default function CompanyForm() {
  const [loading, setLoading] =
    useState(false);

  const [logoFile, setLogoFile] =
    useState<File | null>(null);

  const [logoPreview, setLogoPreview] =
    useState<string>("");

  const {
  register,
  handleSubmit,
  reset,
  formState: { errors },
} = useForm<
  CompanyFormInput,
  any,
  CompanyFormData
>({
  resolver: zodResolver(companySchema),

  defaultValues: {
    companyId: "",
    companyName: "",
    ownerName: "",
    email: "",
    phone: "",
    address: "",
    website: "",
    gstNumber: "",
    plan: "Basic",
    maxEmployees: 25,
  },
});

  /*
   * =========================================================
   * CLEANUP LOGO PREVIEW URL
   * =========================================================
   */

  useEffect(() => {
    return () => {
      if (logoPreview) {
        URL.revokeObjectURL(
          logoPreview
        );
      }
    };
  }, [logoPreview]);

  /*
   * =========================================================
   * LOGO SELECT
   * =========================================================
   */

  function handleLogoChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }

    /*
     * Allowed image types
     */

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (
      !allowedTypes.includes(
        file.type
      )
    ) {
      toast.error(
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
      toast.error(
        "Logo size must be less than 5 MB."
      );

      event.target.value = "";

      return;
    }

    /*
     * Remove old preview URL
     */

    if (logoPreview) {
      URL.revokeObjectURL(
        logoPreview
      );
    }

    /*
     * Save selected file
     */

    setLogoFile(file);

    /*
     * Create preview
     */

    const previewUrl =
      URL.createObjectURL(file);

    setLogoPreview(
      previewUrl
    );
  }

  /*
   * =========================================================
   * UPLOAD LOGO TO CLOUDINARY
   * =========================================================
   */

  async function uploadLogo(
    companyId: string
  ): Promise<string> {
    /*
     * No logo selected
     */

    if (!logoFile) {
      return "";
    }

    /*
     * Create FormData
     */

    const formData =
      new FormData();

    formData.append(
      "file",
      logoFile
    );

    formData.append(
      "companyId",
      companyId
    );

    /*
     * Upload to API
     */

    const response =
      await fetch(
        "/api/upload/company-logo",
        {
          method: "POST",
          body: formData,
        }
      );

    /*
     * Read response
     */

    const result =
      await response.json();

    console.log(
      "Cloudinary upload response:",
      result
    );

    /*
     * Check response
     */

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

    /*
     * Return Cloudinary URL
     */

    return result.url;
  }

  /*
   * =========================================================
   * SUBMIT
   * =========================================================
   */

  async function onSubmit(
    data: CompanyFormData
  ) {
    try {
      setLoading(true);

      /*
       * =====================================================
       * NORMALIZE COMPANY ID
       * =====================================================
       */

      const companyId =
        data.companyId
          .trim()
          .toUpperCase();

      /*
       * =====================================================
       * LOGO UPLOAD
       * =====================================================
       */

      let logoUrl = "";

      if (logoFile) {
        toast.loading(
          "Uploading company logo...",
          {
            id: "company-logo-upload",
          }
        );

        try {
          logoUrl =
            await uploadLogo(
              companyId
            );

          toast.success(
            "Logo uploaded successfully.",
            {
              id: "company-logo-upload",
            }
          );
        } catch (error) {
          toast.error(
            "Logo upload failed.",
            {
              id: "company-logo-upload",
            }
          );

          throw error;
        }
      }

      /*
       * =====================================================
       * CREATE COMPANY IN FIRESTORE
       * =====================================================
       */

      await createCompany({
        ...data,

        companyId,

        /*
         * Cloudinary URL
         */

        logo: logoUrl,

        /*
         * Initial values
         */

        employeeCount: 0,

        status: "Active",

        createdAt: null,
      } as any);

      /*
       * =====================================================
       * SUCCESS
       * =====================================================
       */

      toast.success(
        "Company Created Successfully"
      );

      /*
       * =====================================================
       * RESET FORM
       * =====================================================
       */

      reset({
        companyId: "",
        companyName: "",
        ownerName: "",
        email: "",
        phone: "",
        address: "",
        website: "",
        gstNumber: "",
        plan: "Basic",
        maxEmployees: 25,
      });

      /*
       * =====================================================
       * RESET LOGO
       * =====================================================
       */

      if (logoPreview) {
        URL.revokeObjectURL(
          logoPreview
        );
      }

      setLogoFile(null);

      setLogoPreview("");
    } catch (error: any) {
      console.error(
        "CREATE COMPANY ERROR:",
        error
      );

      toast.dismiss(
        "company-logo-upload"
      );

      /*
       * Duplicate Company ID
       */

      if (
        error?.message?.includes(
          "Company ID already exists"
        )
      ) {
        toast.error(
          "Company ID already exists."
        );
      } else {
        toast.error(
          error?.message ||
            "Failed to create company."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  /*
   * =========================================================
   * INVALID FORM
   * =========================================================
   */

  function onInvalid(
    validationErrors: any
  ) {
    console.log(
      "FORM VALIDATION ERRORS:",
      validationErrors
    );

    const firstError =
      Object.values(
        validationErrors
      )[0] as any;

    toast.error(
      firstError?.message ||
        "Please check the form."
    );
  }

  /*
   * =========================================================
   * UI
   * =========================================================
   */

  return (
    <form
      onSubmit={handleSubmit(
        onSubmit,
        onInvalid
      )}
      className="grid gap-6 lg:grid-cols-2"
    >
      {/* ================================================= */}
      {/* COMPANY ID */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Company ID{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <input
          {...register("companyId")}
          placeholder="Example: ZSN0001"
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white uppercase outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.companyId && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.companyId
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* COMPANY NAME */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Company Name{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <input
          {...register(
            "companyName"
          )}
          placeholder="ZSN Enterprises"
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.companyName && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.companyName
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* COMPANY LOGO */}
      {/* ================================================= */}

      <div className="lg:col-span-2">
        <label className="mb-2 block text-sm font-medium text-white">
          Company Logo

          <span className="ml-2 text-xs font-normal text-slate-500">
            (Optional)
          </span>
        </label>

        <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900 p-5">
          <div className="flex flex-col gap-5 md:flex-row md:items-center">
            {/* Logo Preview */}

            <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-700 bg-slate-800">
              {logoPreview ? (
                <img
                  src={logoPreview}
                  alt="Company logo preview"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="px-2 text-center text-xs text-slate-500">
                  Logo Preview
                </span>
              )}
            </div>

            {/* Upload */}

            <div className="flex-1">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={
                  handleLogoChange
                }
                disabled={loading}
                className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-60"
              />

              <p className="mt-2 text-xs text-slate-500">
                JPG, PNG or WEBP ·
                Maximum 5 MB
              </p>

              {logoFile && (
                <p className="mt-2 text-sm text-cyan-400">
                  Selected:{" "}
                  {logoFile.name}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ================================================= */}
      {/* OWNER NAME */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Owner Name{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <input
          {...register(
            "ownerName"
          )}
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.ownerName && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.ownerName
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* EMAIL */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Email{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <input
          type="email"
          {...register("email")}
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.email && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.email
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* PHONE */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Phone{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <input
          {...register("phone")}
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.phone && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.phone
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* ADDRESS */}
      {/* ================================================= */}

      <div className="lg:col-span-2">
        <label className="mb-2 block text-sm font-medium text-white">
          Address{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <textarea
          rows={4}
          {...register("address")}
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.address && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.address
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* WEBSITE */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Website

          <span className="ml-2 text-xs font-normal text-slate-500">
            (Optional)
          </span>
        </label>

        <input
          {...register("website")}
          placeholder="https://example.com"
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.website && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.website
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* GST */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          GST Number

          <span className="ml-2 text-xs font-normal text-slate-500">
            (Optional)
          </span>
        </label>

        <input
          {...register(
            "gstNumber"
          )}
          placeholder="GST Number"
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.gstNumber && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.gstNumber
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* PLAN */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Plan{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <select
          {...register("plan")}
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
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

        {errors.plan && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.plan
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* MAX EMPLOYEES */}
      {/* ================================================= */}

      <div>
        <label className="mb-2 block text-sm font-medium text-white">
          Max Employees{" "}
          <span className="text-red-500">
            *
          </span>
        </label>

        <input
          type="number"
          {...register(
            "maxEmployees",
            {
              valueAsNumber:
                true,
            }
          )}
          disabled={loading}
          className="w-full rounded-xl border border-slate-700 bg-slate-900 p-3 text-white outline-none focus:border-cyan-500 disabled:cursor-not-allowed disabled:opacity-60"
        />

        {errors.maxEmployees && (
          <p className="mt-1 text-sm text-red-500">
            {
              errors.maxEmployees
                .message
            }
          </p>
        )}
      </div>

      {/* ================================================= */}
      {/* SUBMIT */}
      {/* ================================================= */}

      <div className="lg:col-span-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-cyan-600 px-8 py-3 font-semibold text-white transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? logoFile
              ? "Uploading Logo..."
              : "Creating..."
            : "Create Company"}
        </button>
      </div>
    </form>
  );
}