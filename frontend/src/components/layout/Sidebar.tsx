"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { X, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { NAV, SUPERADMIN_NAV, type NavSection } from "@/lib/nav";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { user, can, hasFeature } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(localStorage.getItem("wfp_sidebar_collapsed") === "1");
  }, []);

  const toggleCollapse = () => {
    setCollapsed((c) => {
      const next = !c;
      localStorage.setItem("wfp_sidebar_collapsed", next ? "1" : "0");
      return next;
    });
  };

  if (!user) return null;

  const isSuper = user.role === "super_admin";
  const sections: NavSection[] = isSuper ? SUPERADMIN_NAV : NAV;

  const visible = sections
    .map((s) => ({
      ...s,
      items: s.items.filter((it) => {
        if (it.roles && !it.roles.includes(user.role)) return false;
        if (it.permission && !can(it.permission)) return false;
        if (it.feature && !hasFeature(it.feature)) return false;
        return true;
      }),
    }))
    .filter((s) => s.items.length > 0);

  // Label / title hide on lg when collapsed (mobile drawer always shows full).
  const hideOnCollapse = collapsed ? "lg:hidden" : "";

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-ink-950/50 lg:hidden" onClick={onClose} />}
      <aside
        className={cn(
          "fixed lg:sticky top-0 z-50 lg:z-0 h-screen shrink-0 flex flex-col text-white transition-[width,transform] duration-300",
          "bg-gradient-to-b from-ink-900 via-brand-950 to-ink-950 border-r border-white/5",
          "w-[268px]",
          collapsed ? "lg:w-[78px]" : "lg:w-[268px]",
          open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3 h-16 shrink-0 border-b border-white/5">
          <Link href={isSuper ? "/admin/dashboard" : "/dashboard"} className="flex items-center gap-2 min-w-0">
            {collapsed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <span className="hidden lg:inline-flex size-10 rounded-xl bg-white shadow-sm items-center justify-center shrink-0">
                <img src="/icon.png" alt="WorkForcePro" className="size-8 object-contain" />
              </span>
            ) : null}
            <span className={collapsed ? "lg:hidden" : ""}>
              <Logo onDark height={34} />
            </span>
          </Link>
          <button className="lg:hidden text-white/70" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4 space-y-5">
          {visible.map((section) => (
            <div key={section.title}>
              <p className={cn("px-3 text-[11px] font-semibold uppercase tracking-wider text-white/35 mb-2", hideOnCollapse)}>
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      title={collapsed ? item.label : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                        collapsed && "lg:justify-center lg:px-0",
                        active ? "bg-white/15 text-white shadow-sm" : "text-white/60 hover:text-white hover:bg-white/8"
                      )}
                    >
                      {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-brand-400" />}
                      <Icon size={19} className={cn("shrink-0", active ? "text-white" : "text-white/55 group-hover:text-white")} />
                      <span className={hideOnCollapse}>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer: plan card + collapse toggle */}
        {!isSuper && user.subscription && (
          <div className={cn("mx-3 mb-2 glass rounded-2xl p-3.5", hideOnCollapse)}>
            <p className="text-xs text-white/50">Current plan</p>
            <p className="font-semibold text-sm">{user.subscription.plan ?? "—"}</p>
            <Link href="/billing" className="mt-1.5 inline-block text-xs text-brand-200 hover:text-white">Manage billing →</Link>
          </div>
        )}

        <button
          onClick={toggleCollapse}
          className="hidden lg:flex items-center gap-2 mx-2.5 mb-3 px-3 py-2.5 rounded-xl text-white/55 hover:text-white hover:bg-white/8 text-sm font-medium transition"
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} /> <span>Collapse</span></>}
        </button>
      </aside>
    </>
  );
}
