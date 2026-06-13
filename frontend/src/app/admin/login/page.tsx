"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Logo } from "@/components/Logo";
import { PageLoader } from "@/components/ui/Misc";
import { Building2, ArrowRight, KeyRound, Sparkles, Check } from "lucide-react";

function destinationFor(role: string, requiresCheckin: boolean) {
  if (role === "super_admin") return "/admin/dashboard";
  if (requiresCheckin) return "/check-in";
  return "/dashboard";
}

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading, requiresCheckin, loginWithToken } = useAuth();
  const { success, error } = useToast();

  const [step, setStep] = useState<"request" | "verify">("request");
  const [companyCode, setCompanyCode] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Already authenticated → go straight to the dashboard.
  useEffect(() => {
    if (!loading && user) {
      router.replace(destinationFor(user.role, requiresCheckin));
    }
  }, [loading, user, requiresCheckin, router]);

  if (loading || user) return <PageLoader />;

  const requestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/auth/request-otp", { company_code: companyCode, identifier });
      setDevOtp(data.data.dev_otp ?? null);
      if (data.data.dev_otp) setCode(data.data.dev_otp);
      setStep("verify");
      success("OTP sent." + (data.data.dev_otp ? " Dev OTP auto-filled." : ""));
    } catch (err) {
      error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post("/auth/verify-otp", { identifier, code });
      loginWithToken(data.data.token, data.data.user, Boolean(data.data.requires_checkin));
      success("Welcome back!");
      router.replace(destinationFor(data.data.user.role, Boolean(data.data.requires_checkin)));
    } catch (err) {
      error(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Left — brand */}
      <div className="gradient-mesh relative hidden lg:flex flex-col justify-between p-12 text-white overflow-hidden">
        <Logo onDark height={56} href="/" />
        <div className="max-w-md animate-rise">
          <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 text-xs font-medium mb-6">
            <Sparkles size={14} /> Secure OTP sign-in
          </div>
          <h1 className="text-4xl font-bold leading-tight">Your workforce command center.</h1>
          <p className="mt-4 text-white/70 text-lg">
            Attendance, leave, payroll, projects and reports — all in one premium dashboard.
          </p>
          <div className="mt-8 space-y-2 text-white/70">
            {["GPS-verified attendance", "Payroll with PF / ESIC / PT", "Exportable advanced reports"].map((f) => (
              <p key={f} className="flex items-center gap-2"><Check size={16} className="text-emerald-400" /> {f}</p>
            ))}
          </div>
        </div>
        <p className="text-white/40 text-sm">© {new Date().getFullYear()} WorkForcePro</p>
      </div>

      {/* Right — form */}
      <div className="flex items-center justify-center p-6 sm:p-12 bg-white">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8"><Logo href="/" height={52} /></div>
          <h2 className="text-2xl font-bold text-ink-900">Sign in to your portal</h2>
          <p className="text-ink-500 mt-1 mb-8">
            {step === "request" ? "Enter your Company ID and email or mobile." : "Enter the OTP we sent you."}
          </p>

          {step === "request" ? (
            <form onSubmit={requestOtp} className="space-y-4">
              <Field label="Company ID">
                <div className="relative">
                  <Building2 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
                  <Input value={companyCode} onChange={(e) => setCompanyCode(e.target.value)} placeholder="e.g. DEMO12345" className="pl-10" required />
                </div>
              </Field>
              <Field label="Email or Mobile">
                <Input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="you@company.com" required />
              </Field>
              <Button type="submit" loading={busy} className="w-full">Send OTP <ArrowRight size={16} /></Button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-4">
              {devOtp && (
                <div className="rounded-xl bg-brand-50 border border-brand-100 px-4 py-3 text-sm text-brand-700 flex items-center gap-2">
                  <KeyRound size={16} /> Dev OTP: <span className="font-mono font-bold">{devOtp}</span>
                </div>
              )}
              <Field label="One-Time Password">
                <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" inputMode="numeric" className="tracking-[0.4em] text-center font-mono text-lg" required />
              </Field>
              <Button type="submit" loading={busy} className="w-full">Verify &amp; Sign in</Button>
              <button type="button" onClick={() => setStep("request")} className="w-full text-sm text-ink-500 hover:text-ink-800">← Use a different account</button>
            </form>
          )}

          <p className="mt-8 text-center text-sm text-ink-500">
            New company? <Link href="/register" className="font-semibold text-brand-600 hover:text-brand-700">Register here</Link>
          </p>
          <p className="mt-2 text-center text-sm text-ink-400">
            <Link href="/" className="hover:text-ink-600">← Back to website</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
