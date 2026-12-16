"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";

import { getCompany } from "@/services/companyService";
import { createCompanyAdmin } from "@/services/adminService";

import {
  adminSchema,
  AdminFormData,
} from "@/lib/validations/adminSchema";

import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import PasswordInput from "@/components/ui/PasswordInput";
import FormLabel from "@/components/ui/FormLabel";
import FormError from "@/components/ui/FormError";

interface CreateAdminFormProps {
  companyId: string;
}

export default function CreateAdminForm({
  companyId,
}: CreateAdminFormProps) {
  const [loading, setLoading] = useState(false);
  const [companyLoading, setCompanyLoading] = useState(true);
  const [actualCompanyId, setActualCompanyId] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AdminFormData>({
    resolver: zodResolver(adminSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  /*
   * Load Company
   *
   * companyId from URL is actually Firestore document ID.
   * We fetch the company and get its actual companyId,
   * for example: ZSN0001.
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

      const company = await getCompany(companyId);

      if (!company) {
        setActualCompanyId("");

        toast.error("Company not found");

        return;
      }

      if (!company.companyId) {
        setActualCompanyId("");

        toast.error("Company ID not found");

        return;
      }

      setActualCompanyId(
        company.companyId.trim().toUpperCase()
      );
    } catch (error) {
      console.error(
        "Failed to load company:",
        error
      );

      setActualCompanyId("");

      toast.error(
        "Failed to load company information"
      );
    } finally {
      setCompanyLoading(false);
    }
  }

  /*
   * Create Company Admin
   */
  async function onSubmit(
    data: AdminFormData
  ) {
    if (!actualCompanyId) {
      toast.error("Company ID is missing");
      return;
    }

    try {
      setLoading(true);

      await createCompanyAdmin({
        ...data,

        /*
         * IMPORTANT:
         * Save actual Company ID.
         *
         * Example:
         * ZSN0001
         */
        companyId: actualCompanyId,
      });

      toast.success(
        "Company Admin Created Successfully"
      );

      reset({
        name: "",
        email: "",
        phone: "",
        password: "",
      });
    } catch (error: any) {
      console.error(
        "Create Company Admin Error:",
        error
      );

      toast.error(
        error?.message ||
          "Failed to create Company Admin"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white">
          Create Company Admin
        </h2>

        <p className="mt-1 text-sm text-slate-400">
          Create an administrator for this company.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
      >
        {/* ========================================= */}
        {/* Company ID */}
        {/* ========================================= */}

        <div>
          <FormLabel
            htmlFor="companyId"
            label="Company ID"
            required
          />

          <Input
            id="companyId"
            value={
              companyLoading
                ? "Loading..."
                : actualCompanyId
            }
            readOnly
            className="bg-slate-800 text-cyan-400"
          />

          {!companyLoading &&
            !actualCompanyId && (
              <p className="mt-1 text-sm text-red-500">
                Company ID not found
              </p>
            )}
        </div>

        {/* ========================================= */}
        {/* Full Name */}
        {/* ========================================= */}

        <div>
          <FormLabel
            htmlFor="name"
            label="Full Name"
            required
          />

          <Input
            id="name"
            placeholder="Enter full name"
            error={!!errors.name}
            {...register("name")}
          />

          <FormError
            message={errors.name?.message}
          />
        </div>

        {/* ========================================= */}
        {/* Email */}
        {/* ========================================= */}

        <div>
          <FormLabel
            htmlFor="email"
            label="Email"
            required
          />

          <Input
            id="email"
            type="email"
            placeholder="example@gmail.com"
            error={!!errors.email}
            {...register("email")}
          />

          <FormError
            message={errors.email?.message}
          />
        </div>

        {/* ========================================= */}
        {/* Phone */}
        {/* ========================================= */}

        <div>
          <FormLabel
            htmlFor="phone"
            label="Phone Number"
            required
          />

          <Input
            id="phone"
            type="tel"
            placeholder="9876543210"
            error={!!errors.phone}
            {...register("phone")}
          />

          <FormError
            message={errors.phone?.message}
          />
        </div>

        {/* ========================================= */}
        {/* Password */}
        {/* ========================================= */}

        <div>
          <FormLabel
            htmlFor="password"
            label="Password"
            required
          />

          <PasswordInput
            id="password"
            placeholder="Minimum 6 characters"
            error={!!errors.password}
            {...register("password")}
          />

          <FormError
            message={errors.password?.message}
          />
        </div>

        {/* ========================================= */}
        {/* Information */}
        {/* ========================================= */}

        <div className="rounded-xl border border-cyan-900 bg-cyan-950/30 p-4">
          <p className="text-sm font-semibold text-cyan-300">
            Company Assignment
          </p>

          <p className="mt-1 text-sm text-slate-400">
            This admin will be permanently associated
            with Company ID{" "}
            <span className="font-semibold text-cyan-400">
              {actualCompanyId || "..."}
            </span>
            .
          </p>
        </div>

        {/* ========================================= */}
        {/* Submit */}
        {/* ========================================= */}

        <div className="pt-2">
          <Button
            type="submit"
            loading={loading}
            disabled={
              loading ||
              companyLoading ||
              !actualCompanyId
            }
          >
            {loading
              ? "Creating..."
              : "Create Company Admin"}
          </Button>
        </div>
      </form>
    </Card>
  );
}