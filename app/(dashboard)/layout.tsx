"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <Header onMenuClick={() => setSidebarOpen(true)} />
      
      <main className="min-h-screen pt-16 transition-all duration-300 md:ml-64">
        {children}
      </main>
    </div>
  );
}