"use client";

import { Menu, LogOut, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { Avatar } from "@/components/ui/Misc";
import { titleCase } from "@/lib/utils";

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur border-b border-[var(--border)] flex items-center justify-between px-4 sm:px-6">
      <button className="lg:hidden text-ink-600" onClick={onMenu}><Menu size={22} /></button>
      <div className="hidden lg:block">
        <p className="text-sm text-ink-500">{user?.company?.name}</p>
      </div>

      <div className="relative ml-auto">
        <button onClick={() => setMenu((m) => !m)} className="flex items-center gap-2.5 rounded-xl hover:bg-ink-100 px-2 py-1.5 transition">
          <Avatar name={user?.name} size={36} />
          <div className="text-left hidden sm:block">
            <p className="text-sm font-semibold text-ink-900 leading-none">{user?.name}</p>
            <p className="text-xs text-ink-500 mt-0.5">{titleCase(user?.role)}</p>
          </div>
          <ChevronDown size={16} className="text-ink-400" />
        </button>

        {menu && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
            <div className="absolute right-0 mt-2 w-56 card p-1.5 z-20 animate-rise">
              <div className="px-3 py-2 border-b border-[var(--border)] mb-1">
                <p className="text-sm font-semibold text-ink-900">{user?.name}</p>
                <p className="text-xs text-ink-500">{user?.email ?? user?.mobile}</p>
              </div>
              <button onClick={logout} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-lg">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
