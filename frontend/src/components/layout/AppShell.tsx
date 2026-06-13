"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { PageLoader } from "@/components/ui/Misc";

// Routes reachable even without an active subscription.
const ALLOWED_WHEN_INACTIVE = ["/billing", "/profile"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, requiresCheckin } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace("/admin/login"); return; }

    const isSuper = user.role === "super_admin";

    // Post-login check-in gate (employees).
    if (!isSuper && requiresCheckin && pathname !== "/check-in") {
      router.replace("/check-in");
      return;
    }

    // Subscription gate (tenant users only).
    if (!isSuper) {
      const active = user.subscription?.is_active;
      const allowed = ALLOWED_WHEN_INACTIVE.some((p) => pathname.startsWith(p));
      if (!active && !allowed) {
        router.replace("/billing");
      }
    }
  }, [user, loading, requiresCheckin, pathname, router]);

  if (loading || !user) return <PageLoader />;

  return (
    <div className="flex min-h-screen">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
