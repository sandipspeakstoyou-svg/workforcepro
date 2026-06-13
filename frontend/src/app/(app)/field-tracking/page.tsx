"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, apiError } from "@/lib/api";
import { useFetch } from "@/lib/hooks";
import { useToast } from "@/components/ui/Toast";
import { PageHeader, EmptyState, Spinner } from "@/components/ui/Misc";
import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { formatDateTime } from "@/lib/utils";
import { TrailMap } from "@/components/ui/TrailMap";
import { Navigation, MapPin, Clock, Route as RouteIcon, Crosshair, ShieldCheck } from "lucide-react";

const PING_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

interface TrailPoint {
  seq: number;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recorded_at: string;
  maps_url: string;
}
interface Trail {
  date: string;
  points: TrailPoint[];
  count: number;
  distance_km: number;
  route_url: string | null;
}

export default function FieldTrackingPage() {
  const { success, error } = useToast();
  const [onDuty, setOnDuty] = useState(false);
  const [lastSent, setLastSent] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data, loading, reload } = useFetch(async () => (await api.get("/location/mine")).data, []);
  const trail = (data?.data as Trail | undefined) ?? null;

  // Resume the on-duty intent across reloads (web tracking only runs while tab is open).
  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("onDuty") === "1") setOnDuty(true);
  }, []);

  const sendPing = useCallback(
    (manual = false) => {
      if (!("geolocation" in navigator)) {
        error("This device has no GPS / geolocation support.");
        return;
      }
      setBusy(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            await api.post("/location/ping", {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              accuracy: pos.coords.accuracy ?? null,
              recorded_at: new Date().toISOString(),
            });
            setLastSent(new Date().toISOString());
            if (manual) success("Location sent.");
            reload();
          } catch (err) {
            error(apiError(err));
          } finally {
            setBusy(false);
          }
        },
        (geoErr) => {
          setBusy(false);
          error(
            geoErr.code === geoErr.PERMISSION_DENIED
              ? "Location permission denied. Please allow location access for this site."
              : "Couldn't get your location. Make sure GPS is on."
          );
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
      );
    },
    [error, success, reload]
  );

  // Start/stop the 5-minute ping loop with the on-duty switch.
  useEffect(() => {
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
    if (onDuty) {
      sendPing();                                  // immediate first fix
      timer.current = setInterval(() => sendPing(), PING_INTERVAL_MS);
    }
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [onDuty, sendPing]);

  const toggle = () => {
    const next = !onDuty;
    setOnDuty(next);
    if (typeof window !== "undefined") localStorage.setItem("onDuty", next ? "1" : "0");
    if (!next) success("You're now off duty. Tracking stopped.");
  };

  const points = trail?.points ?? [];

  return (
    <div>
      <PageHeader
        title="On-Duty Tracking"
        subtitle="Share your live location every 5 minutes while you're on the field."
      />

      {/* On-duty control */}
      <Card className="mb-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className={`size-12 rounded-2xl grid place-items-center ${onDuty ? "bg-emerald-50 text-emerald-600" : "bg-ink-100 text-ink-500"}`}>
              <Navigation size={24} className={onDuty ? "animate-pulse" : ""} />
            </span>
            <div>
              <p className="font-semibold text-ink-900">{onDuty ? "On Duty — tracking active" : "Off Duty"}</p>
              <p className="text-sm text-ink-500">
                {onDuty ? "Your location is shared every 5 minutes." : "Turn on to start sharing your field location."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onDuty && <Button variant="outline" onClick={() => sendPing(true)} loading={busy}><Crosshair size={16} /> Send now</Button>}
            <Button onClick={toggle} variant={onDuty ? "danger" : "primary"}>
              {onDuty ? "Go Off Duty" : "Go On Duty"}
            </Button>
          </div>
        </div>

        {onDuty && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
            <ShieldCheck size={18} className="mt-0.5 shrink-0" />
            <span>Keep this tab open while on the field — browsers only share location while the page is active. Last sent: {lastSent ? formatDateTime(lastSent) : "—"}.</span>
          </div>
        )}
      </Card>

      {/* Today's summary */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Points today" value={trail?.count ?? 0} icon={<MapPin size={22} />} tone="brand" />
        <StatCard label="Distance covered" value={`${trail?.distance_km ?? 0} km`} icon={<RouteIcon size={22} />} tone="violet" />
        <StatCard label="Last update" value={lastSent || points.length ? "Live" : "—"} icon={<Clock size={22} />} tone="emerald" hint={lastSent ? formatDateTime(lastSent) : undefined} />
      </div>

      {/* Today's trail */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-ink-900">Today&apos;s trail</h2>
          {trail?.route_url && (
            <a href={trail.route_url} target="_blank" rel="noopener noreferrer" className="btn-outline">
              <RouteIcon size={15} /> View route on map
            </a>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner className="size-7" /></div>
        ) : points.length === 0 ? (
          <EmptyState icon={<MapPin size={24} />} title="No location points yet" subtitle="Go on duty to start recording your trail for today." />
        ) : (
          <>
          <div className="mb-5"><TrailMap points={points} height={300} /></div>
          <ol className="relative ml-2 space-y-4 border-l border-[var(--border)] pl-6">
            {points.map((p) => (
              <li key={p.seq} className="relative">
                <span className="absolute -left-[1.65rem] top-1 size-6 rounded-full bg-brand-500 text-white text-[11px] font-bold grid place-items-center ring-4 ring-white">{p.seq}</span>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-ink-900">{formatDateTime(p.recorded_at)}</p>
                    <p className="text-xs text-ink-500">{p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}{p.accuracy ? ` · ±${Math.round(p.accuracy)}m` : ""}</p>
                  </div>
                  <a href={p.maps_url} target="_blank" rel="noopener noreferrer" className="text-sm text-brand-600 font-medium hover:underline">Open in Maps</a>
                </div>
              </li>
            ))}
          </ol>
          </>
        )}
      </Card>
    </div>
  );
}
