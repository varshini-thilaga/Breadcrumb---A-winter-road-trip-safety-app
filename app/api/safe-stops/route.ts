import { NextRequest, NextResponse } from "next/server";
import { haversineKm, leafletToCoordinates } from "@/lib/routing";
import { SafeStop, SafeStopType } from "@/lib/types";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

function minDistanceToRouteKm(
  lat: number,
  lng: number,
  sampledRoute: [number, number][]
): number {
  let minKm = Infinity;
  const pt = { lat, lng };
  for (const rPt of sampledRoute) {
    const d = haversineKm(pt, leafletToCoordinates(rPt));
    if (d < minKm) minKm = d;
  }
  return Number(minKm.toFixed(1));
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const coords: [number, number][] = Array.isArray(body?.coordinates)
      ? body.coordinates
      : [];

    if (coords.length === 0) {
      return NextResponse.json({ stops: [] });
    }

    // Sample up to 60 points along the route for corridor distance checks
    const step = Math.max(1, Math.floor(coords.length / 60));
    const sampledRoute = coords.filter((_, idx) => idx % step === 0);

    let minLat = coords[0][0];
    let maxLat = coords[0][0];
    let minLng = coords[0][1];
    let maxLng = coords[0][1];

    for (const [lat, lng] of coords) {
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    }

    const pad = 0.05;
    const bbox = `${(minLat - pad).toFixed(4)},${(minLng - pad).toFixed(
      4
    )},${(maxLat + pad).toFixed(4)},${(maxLng + pad).toFixed(4)}`;

    const query = `
[out:json][timeout:10];
(
  node["amenity"="fuel"](${bbox});
  node["amenity"="hospital"](${bbox});
  node["amenity"="clinic"](${bbox});
  node["amenity"="shelter"](${bbox});
);
out body 50;
`;

    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 9000);

        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: `data=${encodeURIComponent(query)}`,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!res.ok) continue;

        const data: {
          elements?: Array<{
            id: number;
            lat: number;
            lon: number;
            tags?: { amenity?: string; name?: string };
          }>;
        } = await res.json();

        const seen = new Set<string>();
        const stops: SafeStop[] = [];

        for (const el of data.elements || []) {
          if (typeof el.lat !== "number" || typeof el.lon !== "number") {
            continue;
          }
          const amenity = el.tags?.amenity || "shelter";
          let type: SafeStopType = "shelter";
          let fallbackName = "Emergency Shelter";

          if (amenity === "fuel") {
            type = "fuel";
            fallbackName = "Fuel Station";
          } else if (amenity === "hospital" || amenity === "clinic") {
            type = "hospital";
            fallbackName = "Hospital / Clinic";
          }

          const distKm = minDistanceToRouteKm(el.lat, el.lon, sampledRoute);
          if (distKm > 12) continue; // Keep within 12 km corridor of actual road route

          const dedupeKey = `${type}:${el.lat.toFixed(3)}:${el.lon.toFixed(3)}`;
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);

          stops.push({
            id: `osm-${el.id}`,
            type,
            name: el.tags?.name || fallbackName,
            lat: el.lat,
            lng: el.lon,
            distanceFromRouteKm: distKm,
          });
        }

        stops.sort(
          (a, b) => (a.distanceFromRouteKm ?? 0) - (b.distanceFromRouteKm ?? 0)
        );

        return NextResponse.json({ stops: stops.slice(0, 30) });
      } catch {
        // Try next Overpass mirror
      }
    }

    return NextResponse.json({ stops: [], unavailable: true });
  } catch {
    return NextResponse.json({ stops: [], unavailable: true });
  }
}
