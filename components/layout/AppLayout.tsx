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
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-950 text-white">

      <Sidebar />

      <div className="min-w-0 w-full lg:ml-72 lg:w-[calc(100%-18rem)]">

        <Navbar />

        <main className="w-full min-w-0 p-3 sm:p-4 md:p-6 lg:p-8">
          {children}
        </main>

      </div>

    </div>
  );
}