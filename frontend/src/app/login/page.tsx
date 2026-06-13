"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/ui/Misc";

/** Legacy route — the portal login now lives at /admin/login. */
export default function LegacyLoginRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/admin/login");
  }, [router]);
  return <PageLoader />;
}
