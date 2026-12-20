import { Coordinates } from "./types";
import { haversineKm } from "./routing";

export interface PlaceSuggestion {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
  countryCode?: string;
  isSettlement?: boolean;
}

const searchCache = new Map<string, PlaceSuggestion[]>();
let lastRequestTime = 0;

/**
 * Search place names using OpenStreetMap Nominatim + Photon (OSM) so towns like
 * "Palani" aren't shadowed by country-level aliases (e.g., France in Nominatim).
 */
export async function searchPlaces(
  query: string,
  signal?: AbortSignal
): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const cacheKey = trimmed.toLowerCase();
  if (searchCache.has(cacheKey)) {
    return searchCache.get(cacheKey)!;
  }

  // Respect Nominatim's 1 request/second guideline
  const now = Date.now();
  const waitMs = Math.max(0, 1000 - (now - lastRequestTime));
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  if (signal?.aborted) return [];
  lastRequestTime = Date.now();

  const nominatimUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
    trimmed
  )}&limit=6&addressdetails=1`;

  const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
    trimmed
  )}&limit=6`;

  const [nomRes, photonRes] = await Promise.allSettled([
    fetch(nominatimUrl, {
      signal,
      headers: { Accept: "application/json" },
    }),
    fetch(photonUrl, {
      signal,
      headers: { Accept: "application/json" },
    }),
  ]);

  const combined: PlaceSuggestion[] = [];

  if (photonRes.status === "fulfilled" && photonRes.value.ok) {
    try {
      const photonJson: {
        features?: Array<{
          geometry?: { coordinates?: [number, number] };
          properties?: {
            name?: string;
            city?: string;
            state?: string;
            country?: string;
            countrycode?: string;
            osm_value?: string;
            type?: string;
          };
        }>;
      } = await photonRes.value.json();

      for (const f of photonJson.features || []) {
        const coords = f.geometry?.coordinates;
        const p = f.properties;
        if (!coords || !p?.name) continue;
        const parts = [p.name, p.state, p.country].filter(Boolean);
        const displayName = parts.join(", ");
        const shortName = [p.name, p.state || p.country]
          .filter(Boolean)
          .join(", ");
        const isSettlement =
          ["city", "town", "village", "hamlet", "suburb", "district", "county"].includes(
            p.osm_value || ""
          ) || ["city", "town", "village", "locality", "district"].includes(p.type || "");

        combined.push({
          displayName,
          shortName: shortName || p.name,
          lat: coords[1],
          lng: coords[0],
          countryCode: p.countrycode?.toLowerCase(),
          isSettlement,
        });
      }
    } catch {
      // Ignore Photon parse error
    }
  }

  if (nomRes.status === "fulfilled" && nomRes.value.ok) {
    try {
      const nomData: Array<{
        display_name: string;
        lat: string;
        lon: string;
        addresstype?: string;
        address?: { country_code?: string };
      }> = await nomRes.value.json();

      for (const item of nomData) {
        // Skip country-level results if we already have city/town matches
        if (item.addresstype === "country" && combined.length > 0) continue;
        const parts = item.display_name.split(",").map((p) => p.trim());
        const shortName = parts.slice(0, 2).join(", ");
        const lat = parseFloat(item.lat);
        const lng = parseFloat(item.lon);

        const isDup = combined.some(
          (c) => Math.abs(c.lat - lat) < 0.05 && Math.abs(c.lng - lng) < 0.05
        );
        if (!isDup) {
          const isSettlement = [
            "city",
            "town",
            "village",
            "municipality",
            "administrative",
          ].includes(item.addresstype || "");
          combined.push({
            displayName: item.display_name,
            shortName: shortName || item.display_name,
            lat,
            lng,
            countryCode: item.address?.country_code?.toLowerCase(),
            isSettlement,
          });
        }
      }
    } catch {
      // Ignore Nominatim parse error
    }
  }

  const results = combined.slice(0, 8);
  if (results.length > 0) {
    searchCache.set(cacheKey, results);
  }
  return results;
}

/**
 * Pick the best candidate near a reference coordinate, preferring cities/towns
 * over street/road matches.
 */
export function pickClosestPlace(
  candidates: PlaceSuggestion[],
  anchor: Coordinates
): PlaceSuggestion | undefined {
  if (candidates.length === 0) return undefined;
  const settlements = candidates.filter((c) => c.isSettlement);
  const pool = settlements.length > 0 ? settlements : candidates;

  // Prefer the highest-ranked match within the same region (< 1500 km)
  const regional = pool.find((c) => haversineKm(anchor, c) < 1500);
  if (regional) return regional;

  let best = pool[0];
  let bestDist = haversineKm(anchor, best);
  for (let i = 1; i < pool.length; i++) {
    const dist = haversineKm(anchor, pool[i]);
    if (dist < bestDist) {
      bestDist = dist;
      best = pool[i];
    }
  }
  return best;
}

/**
 * Pick the best matching (start, dest) pair when neither was explicitly chosen
 * from the autocomplete dropdown, preferring city/town settlements in the same region.
 */
export function pickBestPlacePair(
  startCandidates: PlaceSuggestion[],
  destCandidates: PlaceSuggestion[]
): { start: PlaceSuggestion; dest: PlaceSuggestion } | undefined {
  if (startCandidates.length === 0 || destCandidates.length === 0) {
    return undefined;
  }

  const sPool = startCandidates.filter((c) => c.isSettlement);
  const dPool = destCandidates.filter((c) => c.isSettlement);
  const starts = sPool.length > 0 ? sPool : startCandidates;
  const dests = dPool.length > 0 ? dPool : destCandidates;

  // Prefer the top-ranked pair that are in the same country or within 2500 km
  for (const s of starts) {
    for (const d of dests) {
      const sameCountry =
        s.countryCode && d.countryCode && s.countryCode === d.countryCode;
      if (sameCountry || haversineKm(s, d) < 2500) {
        return { start: s, dest: d };
      }
    }
  }

  let bestStart = starts[0];
  let bestDest = dests[0];
  let bestDist = haversineKm(bestStart, bestDest);

  for (const s of starts) {
    for (const d of dests) {
      const dist = haversineKm(s, d);
      if (dist < bestDist) {
        bestDist = dist;
        bestStart = s;
        bestDest = d;
      }
    }
  }

  return { start: bestStart, dest: bestDest };
}

/**
 * Reverse geocode coordinates to a readable place name via Nominatim.
 */
export async function reverseGeocode(coords: Coordinates): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      return `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
    }
    const data = await res.json();
    if (data?.display_name) {
      const parts = String(data.display_name)
        .split(",")
        .map((s) => s.trim());
      return parts.slice(0, 3).join(", ");
    }
  } catch {
    // Fallback to raw coordinates if offline or rate-limited
  }
  return `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`;
}
