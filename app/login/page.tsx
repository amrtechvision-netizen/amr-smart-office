"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FaBuilding } from "react-icons/fa";
import toast, { Toaster } from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  async function login(e: React.FormEvent) {
    e.preventDefault();

    try {
      setLoading(true);

      await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      toast.success("Login Successful");

      router.push("/dashboard");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Toaster position="top-right" />

      <main className="min-h-screen bg-slate-950 flex items-center justify-center p-6">

        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-900 w-full max-w-md rounded-2xl p-8 shadow-xl"
        >
          <div className="flex justify-center">
            <div className="w-20 h-20 rounded-full bg-cyan-500 flex items-center justify-center">
              <FaBuilding
                size={36}
                className="text-white"
              />
            </div>
          </div>

          <h1 className="text-center text-3xl font-bold text-white mt-5">
            AMR SMART OFFICE
          </h1>

          <p className="text-center text-gray-400 mt-2">
            Employee Login
          </p>

          <form
            onSubmit={login}
            className="space-y-5 mt-8"
          >
            <input
              type="email"
              placeholder="Email"

              value={email}

              onChange={(e) =>
                setEmail(e.target.value)
              }

              className="w-full p-3 rounded-lg bg-slate-800 text-white outline-none"
            />

            <input
              type="password"
              placeholder="Password"

              value={password}

              onChange={(e) =>
                setPassword(e.target.value)
              }

              className="w-full p-3 rounded-lg bg-slate-800 text-white outline-none"
            />

            <button
              disabled={loading}
              className="w-full bg-cyan-500 hover:bg-cyan-600 py-3 rounded-lg font-semibold text-white"
            >
              {loading ? "Please wait..." : "Login"}
            </button>
          </form>
        </motion.div>

      </main>
    </>
  );
}