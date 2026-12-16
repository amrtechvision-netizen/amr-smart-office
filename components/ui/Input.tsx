"use client";

import { InputHTMLAttributes } from "react";

interface Props
  extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export default function Input({
  error,
  className = "",
  ...props
}: Props) {
  return (
    <input
      {...props}
      className={`
        w-full
        rounded-xl
        border
        bg-slate-900
        px-4
        py-3
        text-white
        placeholder:text-slate-500
        outline-none
        transition-all
        duration-200

        ${
          error
            ? "border-red-500 focus:border-red-500"
            : "border-slate-700 focus:border-cyan-500"
        }

        focus:ring-2
        focus:ring-cyan-500/20

        ${className}
      `}
    />
  );
}