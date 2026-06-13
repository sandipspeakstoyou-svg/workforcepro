"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { PageLoader } from "@/components/ui/Misc";

/**
 * /admin entry point: logged in → role-based dashboard, otherwise → login.
 */
export default function AdminEntry() {
  const router = useRouter();
  const { user, loading, requiresCheckin } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/admin/login");
    } else if (user.role === "super_admin") {
      router.replace("/admin/dashboard");
    } else if (requiresCheckin) {
      router.replace("/check-in");
    } else {
      router.replace("/dashboard");
    }
  }, [user, loading, requiresCheckin, router]);

  return <PageLoader />;
}
