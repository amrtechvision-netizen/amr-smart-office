"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import toast from "react-hot-toast";

import {
  loginSchema,
  LoginSchema,
} from "@/lib/validations/loginSchema";

import { login } from "@/services/authService";

import { useAuth } from "@/context/AuthContext";

export default function LoginForm() {
  const router = useRouter();

  const {
    employee,
    loading: authLoading,
    deviceStatus,
  } = useAuth();

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (authLoading || !employee) return;

    if (employee.role === "superadmin") {
      router.replace("/superadmin/dashboard");
      return;
    }

    if (employee.role === "admin") {
      router.replace("/admin/dashboard");
      return;
    }

    if (employee.role === "employee") {
      if (
        deviceStatus === "registered" ||
        deviceStatus === "authorized"
      ) {
        router.replace("/employee/dashboard");
        return;
      }

      if (
        deviceStatus === "pending" ||
        deviceStatus === "error"
      ) {
        router.replace("/unauthorized");
        return;
      }
    }
  }, [
    employee,
    authLoading,
    deviceStatus,
    router,
  ]);

  async function onSubmit(data: LoginSchema) {
    try {
      setLoading(true);

      await login(
        data.email,
        data.password
      );

      toast.success("Login Successful");

    } catch (error: any) {
      console.error("Login Error:", error);

      toast.error(
        error?.message || "Login failed"
      );

    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl bg-slate-900 p-8 shadow-2xl">

      {/* Header */}

      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold text-cyan-400">
          AMR SMART OFFICE
        </h1>

        <p className="mt-2 text-gray-400">
          Sign in to continue
        </p>
      </div>

      {/* Login Form */}

      <form
        method="post"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-6"
      >

        {/* Email */}

        <div>
          <label className="text-sm font-medium">
            Email
          </label>

          <div className="mt-2 flex items-center rounded-xl border border-slate-700 bg-slate-800 px-4">
            <Mail size={18} />

            <input
              {...register("email")}
              type="email"
              className="w-full bg-transparent px-3 py-3 outline-none"
              placeholder="Email"
            />
          </div>

          <p className="mt-1 text-sm text-red-500">
            {errors.email?.message}
          </p>
        </div>

        {/* Password */}

        <div>
          <label className="text-sm font-medium">
            Password
          </label>

          <div className="mt-2 flex items-center rounded-xl border border-slate-700 bg-slate-800 px-4">
            <Lock size={18} />

            <input
              {...register("password")}
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              className="w-full bg-transparent px-3 py-3 outline-none"
              placeholder="Password"
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(!showPassword)
              }
              className="text-slate-400 hover:text-white"
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          <p className="mt-1 text-sm text-red-500">
            {errors.password?.message}
          </p>
        </div>

        {/* Login Button */}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-cyan-500 py-3 font-semibold transition hover:bg-cyan-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading
            ? "Signing In..."
            : "Login"}
        </button>

      </form>
    </div>
  );
}