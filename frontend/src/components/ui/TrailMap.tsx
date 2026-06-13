"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export interface TrailMapPoint {
  seq: number;
  latitude: number;
  longitude: number;
  recorded_at?: string;
}

/**
 * Interactive OpenStreetMap (Leaflet) showing a location trail as a numbered
 * polyline 1→2→3. No API key required. Leaflet is loaded client-side only.
 */
export function TrailMap({ points, height = 320 }: { points: TrailMapPoint[]; height?: number }) {
  const elRef = useRef<HTMLDivElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const layerRef = useRef<any>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !elRef.current) return;

      // Init once.
      if (!mapRef.current) {
        mapRef.current = L.map(elRef.current, { scrollWheelZoom: false, attributionControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap',
        }).addTo(mapRef.current);
      }

      const map = mapRef.current;

      // Clear previous trail layer.
      if (layerRef.current) { map.removeLayer(layerRef.current); layerRef.current = null; }

      const valid = points.filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
      if (valid.length === 0) {
        map.setView([20.5937, 78.9629], 4); // India fallback
        return;
      }

      const group = L.featureGroup();
      const latlngs = valid.map((p) => [p.latitude, p.longitude] as [number, number]);

      // Route polyline.
      L.polyline(latlngs, { color: "#6366f1", weight: 4, opacity: 0.8 }).addTo(group);

      // Numbered markers.
      valid.forEach((p, i) => {
        const isLast = i === valid.length - 1;
        const color = i === 0 ? "#10b981" : isLast ? "#ef4444" : "#6366f1";
        const icon = L.divIcon({
          className: "trail-pin",
          html: `<span style="display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:${color};color:#fff;font-size:12px;font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,.4);border:2px solid #fff">${p.seq}</span>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        });
        const when = p.recorded_at ? new Date(p.recorded_at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
        L.marker([p.latitude, p.longitude], { icon })
          .bindPopup(`<b>Point ${p.seq}</b>${when ? `<br>${when}` : ""}<br>${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`)
          .addTo(group);
      });

      group.addTo(map);
      layerRef.current = group;
      map.fitBounds(group.getBounds().pad(0.25), { maxZoom: 16 });
      // Map may have been hidden when sized; correct it next tick.
      setTimeout(() => map.invalidateSize(), 80);
    })();

    return () => { cancelled = true; };
  }, [points]);

  // Tear down on unmount.
  useEffect(() => {
    return () => {
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, []);

  return <div ref={elRef} style={{ height }} className="w-full rounded-xl overflow-hidden border border-[var(--border)] z-0" />;
}

export default TrailMap;
