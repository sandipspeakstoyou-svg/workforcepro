"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { MapPin, Clock, Home, Briefcase, Navigation } from "lucide-react";

const TYPES = [
  { key: "office", label: "Office", icon: Briefcase },
  { key: "work_from_home", label: "Work From Home", icon: Home },
  { key: "field_visit", label: "Field Visit", icon: Navigation },
];

export default function CheckInPage() {
  const router = useRouter();
  const { user, setRequiresCheckin, refresh } = useAuth();
  const { success, error } = useToast();
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [type, setType] = useState("office");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
    return () => clearInterval(t);
  }, []);

  const checkIn = async () => {
    setLoading(true);
    try {
      await api.post("/attendance/check-in", {
        latitude: coords?.lat ?? null,
        longitude: coords?.lng ?? null,
        type,
      });
      setRequiresCheckin(false);
      await refresh();
      success("Checked in. Have a great day!");
      router.replace("/dashboard");
    } catch (err) {
      error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <div className="card p-8 text-center animate-rise">
        <p className="text-ink-500">Good {now.getHours() < 12 ? "morning" : now.getHours() < 17 ? "afternoon" : "evening"},</p>
        <h1 className="text-2xl font-bold text-ink-900">{user?.name?.split(" ")[0]} 👋</h1>

        <div className="my-8">
          <div className="inline-flex items-center gap-2 text-4xl font-bold text-ink-900 tabular-nums">
            <Clock className="text-brand-500" size={32} />
            {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </div>
          <p className="text-ink-500 mt-1">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>

        <div className="flex items-center justify-center gap-2 text-sm mb-6">
          <MapPin size={16} className={coords ? "text-emerald-500" : "text-amber-500"} />
          <span className={coords ? "text-emerald-600" : "text-amber-600"}>
            {coords ? `Location captured (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : "Getting your location…"}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {TYPES.map((t) => {
            const Icon = t.icon;
            const active = type === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setType(t.key)}
                className={`rounded-2xl border p-4 transition-all ${active ? "border-brand-400 bg-brand-50 ring-4 ring-brand-100" : "border-[var(--border)] hover:bg-ink-50"}`}
              >
                <Icon size={22} className={`mx-auto mb-1.5 ${active ? "text-brand-600" : "text-ink-400"}`} />
                <p className={`text-xs font-medium ${active ? "text-brand-700" : "text-ink-600"}`}>{t.label}</p>
              </button>
            );
          })}
        </div>

        <Button className="w-full text-base py-3.5" loading={loading} onClick={checkIn}>
          Check in to start your day
        </Button>
        <p className="text-xs text-ink-400 mt-4">You must check in before accessing your workspace.</p>
      </div>
    </div>
  );
}
