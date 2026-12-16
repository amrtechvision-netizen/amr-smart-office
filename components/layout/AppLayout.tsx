"use client";

import { ReactNode } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";

interface Props {
  children: ReactNode;
}

export default function AppLayout({
  children,
}: Props) {
  return (
    <div className="min-h-screen bg-slate-950 text-white">

      <Sidebar />

      <div className="lg:ml-72">

        <Navbar />

        <main className="p-6 lg:p-8">

          {children}

        </main>

      </div>

    </div>
  );
}