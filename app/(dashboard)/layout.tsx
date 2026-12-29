"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import ChatGptAssistant from "@/components/layout/ChatGptAssistant";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <Header onMenuClick={() => setSidebarOpen(true)} />

      <main className="min-h-screen pb-20 pt-16 transition-all duration-300 md:ml-64 md:pb-6">
        {children}
      </main>

      <ChatGptAssistant />
      <MobileBottomNav />
    </div>
  );
}
