"use client";

import {
  Eye,
  EyeOff,
} from "lucide-react";

import {
  useState,
  InputHTMLAttributes,
} from "react";

interface Props
  extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export default function PasswordInput({
  error,
  ...props
}: Props) {
  const [show, setShow] =
    useState(false);

  return (
    <div className="relative">

      <input
        {...props}
        type={show ? "text" : "password"}
        className={`
        w-full
        rounded-xl
        border
        bg-slate-900
        px-4
        py-3
        pr-12
        text-white
        outline-none

        ${
          error
            ? "border-red-500"
            : "border-slate-700 focus:border-cyan-500"
        }

        focus:ring-2
        focus:ring-cyan-500/20
        `}
      />

      <button
        type="button"
        onClick={() =>
          setShow(!show)
        }
        className="absolute right-3 top-3 text-slate-400"
      >
        {show ? (
          <EyeOff size={20} />
        ) : (
          <Eye size={20} />
        )}
      </button>

    </div>
  );
}