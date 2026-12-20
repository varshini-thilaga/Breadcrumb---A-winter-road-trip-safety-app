import { Coordinates, RouteData, RouteSegmentMidpoint } from "./types";

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function isValidCoordinates(c: Coordinates | null | undefined): c is Coordinates {
  if (!c) return false;
  return (
    typeof c.lat === "number" &&
    typeof c.lng === "number" &&
    Number.isFinite(c.lat) &&
    Number.isFinite(c.lng) &&
    c.lat >= -90 &&
    c.lat <= 90 &&
    c.lng >= -180 &&
    c.lng <= 180 &&
    !(c.lat === 0 && c.lng === 0)
  );
}

/**
 * Convert a single GeoJSON [longitude, latitude] coordinate into Leaflet [latitude, longitude].
 */
export function geoJsonCoordToLeaflet(
  coord: [number, number]
): [number, number] {
  return [coord[1], coord[0]];
}

/**
 * Convert an array of GeoJSON [longitude, latitude] coordinates into Leaflet [latitude, longitude] pairs,
 * filtering out any invalid points.
 */
export function geoJsonLineToLeaflet(
  coords: [number, number][]
): [number, number][] {
  const result: [number, number][] = [];
  for (const pt of coords) {
    if (!Array.isArray(pt) || pt.length < 2) continue;
    const [lng, lat] = pt;
    if (isValidCoordinates({ lat, lng })) {
      result.push([lat, lng]);
    }
  }
  return result;
}

/**
 * Convert a Leaflet [lat, lng] tuple to a { lat, lng } object.
 */
export function leafletToCoordinates([lat, lng]: [number, number]): Coordinates {
  return { lat, lng };
}

export function haversineKm(a: Coordinates, b: Coordinates): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/**
 * Calculate total road distance along a Leaflet [lat, lng] polyline in km.
 */
export function calculatePolylineDistanceKm(coords: [number, number][]): number {
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    total += haversineKm(
      leafletToCoordinates(coords[i - 1]),
      leafletToCoordinates(coords[i])
    );
  }
  return Number(total.toFixed(1));
}

/**
 * Generate weather checkpoints every ~20 km along the actual road geometry.
 * Example for a 110 km route: checkpoints at ~20 km, ~40 km, ~60 km, ~80 km, ~100 km.
 */
export function computeSegmentMidpoints(
  coords: [number, number][],
  intervalKm = 20
): RouteSegmentMidpoint[] {
  if (coords.length < 2) return [];

  const checkpoints: RouteSegmentMidpoint[] = [];
  let totalDistance = 0;
  let nextTargetKm = intervalKm;

  for (let i = 1; i < coords.length; i++) {
    const prev = leafletToCoordinates(coords[i - 1]);
    const curr = leafletToCoordinates(coords[i]);
    const stepKm = haversineKm(prev, curr);

    while (stepKm > 0 && totalDistance + stepKm >= nextTargetKm) {
      const ratio = (nextTargetKm - totalDistance) / stepKm;
      const lat = Number((prev.lat + (curr.lat - prev.lat) * ratio).toFixed(5));
      const lng = Number((prev.lng + (curr.lng - prev.lng) * ratio).toFixed(5));

      const isDup = checkpoints.some(
        (cp) => Math.abs(cp.lat - lat) < 0.0005 && Math.abs(cp.lng - lng) < 0.0005
      );
      if (!isDup) {
        checkpoints.push({
          index: checkpoints.length,
          lat,
          lng,
          distanceFromStartKm: Number(nextTargetKm.toFixed(1)),
        });
      }
      nextTargetKm += intervalKm;
    }

    totalDistance += stepKm;
  }

  // For short routes (< 20 km), place one checkpoint at the route midpoint
  if (checkpoints.length === 0) {
    const midIdx = Math.floor(coords.length / 2);
    checkpoints.push({
      index: 0,
      lat: Number(coords[midIdx][0].toFixed(5)),
      lng: Number(coords[midIdx][1].toFixed(5)),
      distanceFromStartKm: Number((totalDistance / 2).toFixed(1)),
    });
  }

  return checkpoints;
}

/**
 * Validate that a returned route geometry is geographically consistent with start & end.
 */
function validateRouteGeometry(
  leafletCoords: [number, number][],
  start: Coordinates,
  end: Coordinates,
  distanceKm: number
): boolean {
  if (leafletCoords.length < 2 || distanceKm <= 0) return false;

  const routeStart = leafletToCoordinates(leafletCoords[0]);
  const routeEnd = leafletToCoordinates(leafletCoords[leafletCoords.length - 1]);

  // Endpoints must be within 50 km of requested start and destination
  if (haversineKm(start, routeStart) > 50 || haversineKm(end, routeEnd) > 50) {
    return false;
  }

  // Road distance should be realistic relative to straight-line distance
  const straightKm = haversineKm(start, end);
  if (distanceKm < straightKm * 0.85) return false;
  if (straightKm > 10 && distanceKm > straightKm * 4 + 50) return false;

  return true;
}

/**
 * Fetch a driving route using OpenRouteService if NEXT_PUBLIC_ORS_KEY is configured,
 * otherwise fall back to the public OSRM API.
 */
export async function fetchDrivingRoute(
  start: Coordinates,
  end: Coordinates
): Promise<RouteData> {
  if (!isValidCoordinates(start) || !isValidCoordinates(end)) {
    throw new Error("Invalid start or destination coordinates");
  }

  const orsKey = process.env.NEXT_PUBLIC_ORS_KEY;

  if (orsKey && orsKey.trim().length > 0) {
    try {
      const orsRes = await fetch(
        "https://api.openrouteservice.org/v2/directions/driving-car/geojson",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: orsKey.trim(),
          },
          body: JSON.stringify({
            coordinates: [
              [start.lng, start.lat],
              [end.lng, end.lat],
            ],
          }),
        }
      );

      if (orsRes.ok) {
        const orsJson = await orsRes.json();
        const feature = orsJson?.features?.[0];
        const rawCoords: [number, number][] | undefined =
          feature?.geometry?.coordinates;
        if (rawCoords && rawCoords.length >= 2) {
          const leafletCoords = geoJsonLineToLeaflet(rawCoords);
          const summary = feature?.properties?.summary || {};
          const distanceKm =
            summary.distance > 0
              ? Number((summary.distance / 1000).toFixed(1))
              : calculatePolylineDistanceKm(leafletCoords);
          const durationMin = Math.round((summary.duration || 0) / 60);

          if (validateRouteGeometry(leafletCoords, start, end, distanceKm)) {
            return {
              coordinates: leafletCoords,
              distanceKm,
              durationMin,
              segmentMidpoints: computeSegmentMidpoints(leafletCoords, 20),
              provider: "ors",
            };
          }
        }
      }
    } catch {
      // Fall through to OSRM if ORS fails
    }
  }

  // Fallback to public OSRM API
  const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;
  const osrmRes = await fetch(osrmUrl);
  if (!osrmRes.ok) {
    throw new Error("OSRM routing failed");
  }

  const osrmJson = await osrmRes.json();
  const route = osrmJson?.routes?.[0];
  const rawCoords: [number, number][] | undefined = route?.geometry?.coordinates;

  if (!route || !rawCoords || rawCoords.length < 2) {
    throw new Error("No driving route found");
  }

  const leafletCoords = geoJsonLineToLeaflet(rawCoords);
  const distanceKm =
    route.distance > 0
      ? Number((route.distance / 1000).toFixed(1))
      : calculatePolylineDistanceKm(leafletCoords);
  const durationMin = Math.round((route.duration || 0) / 60);

  if (!validateRouteGeometry(leafletCoords, start, end, distanceKm)) {
    throw new Error("Returned route failed geographic validation");
  }

  return {
    coordinates: leafletCoords,
    distanceKm,
    durationMin,
    segmentMidpoints: computeSegmentMidpoints(leafletCoords, 20),
    provider: "osrm",
  };
}
