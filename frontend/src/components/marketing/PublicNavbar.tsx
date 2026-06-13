"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/#pricing" },
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-all duration-300 bg-white/85 backdrop-blur-xl",
        scrolled ? "shadow-[0_6px_24px_rgba(15,23,42,0.08)] border-b border-[var(--border)]" : "border-b border-transparent"
      )}
    >
      <div className={cn("max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between transition-all duration-300", scrolled ? "h-[72px]" : "h-[84px]")}>
        <Logo href="/" height={scrolled ? 56 : 64} />

        <nav className="hidden md:flex items-center gap-1">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "px-3.5 py-2 rounded-lg text-sm font-medium transition-colors",
                  active ? "text-brand-700 bg-brand-50" : "text-ink-600 hover:text-ink-900 hover:bg-ink-50"
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <Link href="/admin" className="btn-primary">Go to Dashboard</Link>
          ) : (
            <>
              <Link href="/admin/login" className="text-sm font-semibold text-ink-700 hover:text-brand-700 px-3 py-2 transition-colors">Sign in</Link>
              <Link href="/register" className="btn-primary">Get Started</Link>
            </>
          )}
        </div>

        <button className="md:hidden text-ink-800" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu size={26} />
        </button>
      </div>

      {/* Mobile slide-in sidebar drawer */}
      <div className={cn("md:hidden fixed inset-0 z-[70]", open ? "visible" : "invisible pointer-events-none")}>
        <div
          className={cn("absolute inset-0 bg-ink-950/50 backdrop-blur-sm transition-opacity duration-300", open ? "opacity-100" : "opacity-0")}
          onClick={() => setOpen(false)}
        />
        <aside
          className={cn(
            "absolute right-0 top-0 h-full w-[290px] max-w-[84%] bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-out",
            open ? "translate-x-0" : "translate-x-full"
          )}
        >
          <div className="flex items-center justify-between px-4 h-[76px] border-b border-[var(--border)] shrink-0">
            <Logo href="/" height={46} />
            <button onClick={() => setOpen(false)} aria-label="Close menu" className="size-9 grid place-items-center rounded-lg text-ink-600 hover:bg-ink-100">
              <X size={22} />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {LINKS.map((l) => {
              const active = pathname === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "block px-3.5 py-3 rounded-xl font-medium transition-colors",
                    active ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-ink-50"
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[var(--border)] space-y-2 shrink-0">
            {user ? (
              <Link href="/admin" className="btn-primary w-full" onClick={() => setOpen(false)}>Go to Dashboard</Link>
            ) : (
              <>
                <Link href="/admin/login" className="btn-outline w-full" onClick={() => setOpen(false)}>Sign in</Link>
                <Link href="/register" className="btn-primary w-full" onClick={() => setOpen(false)}>Get Started</Link>
              </>
            )}
          </div>
        </aside>
      </div>
    </header>
  );
}
