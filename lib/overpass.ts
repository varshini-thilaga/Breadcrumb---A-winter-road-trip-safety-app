import { SafeStop } from "./types";

/**
 * Query Safe Stops (fuel stations, hospitals, shelters) along the route
 * via our /api/safe-stops route handler (handles Overpass mirrors & timeouts cleanly).
 */
export async function fetchSafeStopsNearRoute(
  coords: [number, number][]
): Promise<SafeStop[]> {
  if (coords.length === 0) return [];

  try {
    const res = await fetch("/api/safe-stops", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ coordinates: coords }),
    });

    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.stops) ? data.stops : [];
  } catch {
    return [];
  }
}
