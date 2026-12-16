"use client";

import { ButtonHTMLAttributes } from "react";

interface Props
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

export default function Button({
  loading,
  children,
  ...props
}: Props) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className="
      w-full
      rounded-xl
      bg-cyan-600
      py-3
      font-semibold
      text-white
      transition
      hover:bg-cyan-700
      disabled:cursor-not-allowed
      disabled:opacity-60"
    >
      {loading
        ? "Please wait..."
        : children}
    </button>
  );
}