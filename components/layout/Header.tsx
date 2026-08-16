"use client";

import { Bell, User, Menu } from "lucide-react";

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md transition-all duration-300 sm:px-8 md:left-64">
      <div className="flex items-center gap-3">
        <button 
          onClick={onMenuClick}
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden"
        >
          <Menu size={20} strokeWidth={2.5} />
        </button>
        <h2 className="hidden text-sm font-bold tracking-tight text-slate-900 sm:block">
          Overview
        </h2>
      </div>
      
      <div className="flex items-center gap-2 sm:gap-4">
        <button className="relative rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
          <Bell size={18} strokeWidth={2.5} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-indigo-500" />
        </button>
        <div className="h-6 w-px bg-slate-200 mx-1 sm:mx-2" />
        <div className="flex items-center gap-3 cursor-pointer rounded-full p-1 transition-colors hover:bg-slate-50">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-sm">
            <User size={16} strokeWidth={2.5} />
          </div>
          <div className="hidden sm:block pr-2">
            <p className="text-sm font-bold text-slate-900 leading-none">Subhadip </p>
            <p className="text-[11px] font-semibold text-slate-500 mt-1 leading-none">Personal Account</p>
          </div>
        </div>
      </div>
    </header>
  );
}