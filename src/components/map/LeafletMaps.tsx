"use client";

// Leaflet touches `window`, so this file is only ever loaded through next/dynamic (see ./index.tsx).
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, type ReactNode } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { Location } from "../../../convex/model";

export const FALLBACK_CENTER: Location = { lat: 31.902, lng: 35.206 }; // central Ramallah

const tiles = (
  <TileLayer
    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
    maxZoom={19}
  />
);

// A CSS pin instead of Leaflet's default PNG marker, which breaks under bundlers.
const pin = (tone: "available" | "busy" | "picked") =>
  L.divIcon({
    className: "",
    html: `<span class="ll-pin ll-pin-${tone}"></span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26],
  });

const youIcon = L.divIcon({ className: "", html: '<span class="ll-you"></span>', iconSize: [18, 18], iconAnchor: [9, 9] });

function Recenter({ center }: { center: Location }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [map, center.lat, center.lng]);
  return null;
}

// Frames every pin (and you, if known) once the pins are known.
function FitToPins({ points }: { points: Location[] }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat},${p.lng}`).join("|");
  useEffect(() => {
    if (points.length === 0) return;
    map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number])), { padding: [48, 48], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands in for `points`
  }, [map, key]);
  return null;
}

export type MapTool = { id: string; location: Location; available: boolean; popup: ReactNode };

export function ToolsMap({ tools, you }: { tools: MapTool[]; you: Location | null }) {
  const center = you ?? tools[0]?.location ?? FALLBACK_CENTER;
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={14} scrollWheelZoom className="h-full w-full">
      {tiles}
      <FitToPins points={you ? [you, ...tools.map((t) => t.location)] : tools.map((t) => t.location)} />
      {you && (
        <>
          <Marker position={[you.lat, you.lng]} icon={youIcon} />
          <Circle center={[you.lat, you.lng]} radius={1000} pathOptions={{ color: "#047857", weight: 1, fillOpacity: 0.05 }} />
        </>
      )}
      {tools.map((tool) => (
        <Marker key={tool.id} position={[tool.location.lat, tool.location.lng]} icon={pin(tool.available ? "available" : "busy")}>
          <Popup minWidth={220}>{tool.popup}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

function ClickToPlace({ onPick }: { onPick: (location: Location) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

export function PickerMap({ value, onChange }: { value: Location | undefined; onChange: (location: Location) => void }) {
  const center = value ?? FALLBACK_CENTER;
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={value ? 15 : 13} className="h-full w-full">
      {tiles}
      <ClickToPlace onPick={onChange} />
      {value && (
        <>
          <Recenter center={value} />
          <Marker position={[value.lat, value.lng]} icon={pin("picked")} />
        </>
      )}
    </MapContainer>
  );
}
