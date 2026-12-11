"use client";

import type { T } from "@/lib/i18n";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Location } from "../../../convex/model";

const loading = () => <Skeleton className="h-full w-full rounded-none" />;
export const ToolsMap = dynamic(() => import("./LeafletMaps").then((m) => m.ToolsMap), { ssr: false, loading });
export const PickerMap = dynamic(() => import("./LeafletMaps").then((m) => m.PickerMap), { ssr: false, loading });
export type { MapTool } from "./LeafletMaps";

// Asks the browser for the user's position once. Stays null if they decline.
export function useMyLocation() {
  const [location, setLocation] = useState<Location | null>(null);
  const [status, setStatus] = useState<"idle" | "asking" | "denied">("idle");
  function locate(onFound?: (location: Location) => void) {
    if (!navigator.geolocation) return setStatus("denied");
    setStatus("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const found = { lat: p.coords.latitude, lng: p.coords.longitude };
        setLocation(found);
        setStatus("idle");
        onFound?.(found);
      },
      () => setStatus("denied"),
      { timeout: 10_000 },
    );
  }
  return { location, status, locate };
}

// Great-circle distance in km.
export function distanceKm(a: Location, b: Location) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number, t: T) {
  return km < 1 ? t("{d} m away", { d: Math.max(100, Math.round(km * 10) * 100) }) : t("{d} km away", { d: km.toFixed(1) });
}
