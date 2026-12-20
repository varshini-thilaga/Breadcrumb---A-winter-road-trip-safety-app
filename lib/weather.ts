import { RouteSegmentMidpoint } from "./types";

export interface HourlyWeatherPoint {
  timeIso: string;
  temperatureC: number;
  snowfallCm: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  visibilityM: number;
  precipitationMm: number;
}

export interface SegmentWeather {
  segmentIndex: number;
  distanceFromStartKm: number;
  lat: number;
  lng: number;
  arrivalTimeMs: number;
  arrivalLabel: string;
  forecast: HourlyWeatherPoint;
  hourlySeries: HourlyWeatherPoint[];
}

export interface RouteWeatherResult {
  segments: SegmentWeather[];
  isDemo: boolean;
  fallbackUsed: boolean;
  errorMessage?: string;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const weatherCache = new Map<
  string,
  { timestamp: number; hourlySeries: HourlyWeatherPoint[] }
>();

function formatArrivalTime(ms: number): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function findClosestHour(
  series: HourlyWeatherPoint[],
  targetMs: number
): HourlyWeatherPoint {
  if (series.length === 0) {
    return {
      timeIso: new Date(targetMs).toISOString(),
      temperatureC: 0,
      snowfallCm: 0,
      windSpeedKmh: 10,
      windGustsKmh: 15,
      visibilityM: 10000,
      precipitationMm: 0,
    };
  }

  let best = series[0];
  let bestDiff = Math.abs(new Date(series[0].timeIso).getTime() - targetMs);

  for (let i = 1; i < series.length; i++) {
    const diff = Math.abs(new Date(series[i].timeIso).getTime() - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = series[i];
    }
  }
  return best;
}

async function fetchPointHourlyForecast(
  lat: number,
  lng: number
): Promise<HourlyWeatherPoint[]> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.hourlySeries;
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(
    4
  )}&longitude=${lng.toFixed(
    4
  )}&hourly=snowfall,temperature_2m,wind_speed_10m,wind_gusts_10m,visibility,precipitation&forecast_days=2&timezone=auto`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) {
      throw new Error("Open-Meteo request failed");
    }

    const data = await res.json();
    const h = data?.hourly;
    const times: string[] = h?.time || [];
    const series: HourlyWeatherPoint[] = times.map((timeIso, idx) => ({
      timeIso,
      temperatureC: Number(h.temperature_2m?.[idx] ?? 0),
      snowfallCm: Number(h.snowfall?.[idx] ?? 0),
      windSpeedKmh: Number(h.wind_speed_10m?.[idx] ?? 0),
      windGustsKmh: Number(h.wind_gusts_10m?.[idx] ?? 0),
      visibilityM: Number(h.visibility?.[idx] ?? 10000),
      precipitationMm: Number(h.precipitation?.[idx] ?? 0),
    }));

    weatherCache.set(key, { timestamp: Date.now(), hourlySeries: series });
    return series;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

/**
 * Sample mountain weather for Demo Mode so it works 100% offline without live APIs.
 */
export function getDemoRouteWeather(
  midpoints: RouteSegmentMidpoint[],
  totalDistanceKm: number,
  routeDurationMin: number,
  departureTimeMs = Date.now()
): RouteWeatherResult {
  const safeTotalKm = Math.max(1, totalDistanceKm);
  const nowHour = new Date(departureTimeMs);
  nowHour.setMinutes(0, 0, 0);

  const segments: SegmentWeather[] = midpoints.map((mp, idx) => {
    const ratio = Math.min(1, mp.distanceFromStartKm / safeTotalKm);
    const arrivalTimeMs =
      departureTimeMs + ratio * routeDurationMin * 60 * 1000;

    // Simulate worsening mountain pass weather in the middle/high segments
    const isHighPass = idx >= 2 && idx <= midpoints.length - 2;
    const isValley = idx === 1;

    const baseTemp = isHighPass ? -11 : isValley ? -3 : 1;
    const baseSnow = isHighPass ? 2.6 : isValley ? 0.6 : 0;
    const baseGusts = isHighPass ? 56 : isValley ? 28 : 16;
    const baseVis = isHighPass ? 450 : isValley ? 3200 : 10000;

    const hourlySeries: HourlyWeatherPoint[] = Array.from(
      { length: 24 },
      (_, hOffset) => {
        const t = new Date(nowHour.getTime() + hOffset * 3600 * 1000);
        // Storm clears up after ~6 hours
        const stormFactor = hOffset >= 5 && hOffset <= 10 ? 0.2 : 1;
        return {
          timeIso: t.toISOString(),
          temperatureC: Number((baseTemp + (hOffset >= 6 ? 3 : 0)).toFixed(1)),
          snowfallCm: Number((baseSnow * stormFactor).toFixed(1)),
          windSpeedKmh: Math.round(baseGusts * 0.65 * stormFactor + 6),
          windGustsKmh: Math.round(baseGusts * stormFactor + 8),
          visibilityM: Math.round(
            stormFactor < 1 ? Math.max(baseVis, 8000) : baseVis
          ),
          precipitationMm: Number((baseSnow * 1.2 * stormFactor).toFixed(1)),
        };
      }
    );

    const forecast = findClosestHour(hourlySeries, arrivalTimeMs);

    return {
      segmentIndex: mp.index,
      distanceFromStartKm: mp.distanceFromStartKm,
      lat: mp.lat,
      lng: mp.lng,
      arrivalTimeMs,
      arrivalLabel: formatArrivalTime(arrivalTimeMs),
      forecast,
      hourlySeries,
    };
  });

  return {
    segments,
    isDemo: true,
    fallbackUsed: false,
  };
}

/**
 * Fetch Open-Meteo hourly forecasts for all route segment midpoints in parallel,
 * matching each segment's expected arrival time.
 */
export async function fetchRouteWeather(
  midpoints: RouteSegmentMidpoint[],
  totalDistanceKm: number,
  routeDurationMin: number,
  departureTimeMs = Date.now()
): Promise<RouteWeatherResult> {
  if (midpoints.length === 0) {
    return { segments: [], isDemo: false, fallbackUsed: false };
  }

  const safeTotalKm = Math.max(1, totalDistanceKm);

  try {
    const allSeries = await Promise.all(
      midpoints.map((mp) => fetchPointHourlyForecast(mp.lat, mp.lng))
    );

    const segments: SegmentWeather[] = midpoints.map((mp, idx) => {
      const ratio = Math.min(1, mp.distanceFromStartKm / safeTotalKm);
      const arrivalTimeMs =
        departureTimeMs + ratio * routeDurationMin * 60 * 1000;
      const series = allSeries[idx];
      const forecast = findClosestHour(series, arrivalTimeMs);

      return {
        segmentIndex: mp.index,
        distanceFromStartKm: mp.distanceFromStartKm,
        lat: mp.lat,
        lng: mp.lng,
        arrivalTimeMs,
        arrivalLabel: formatArrivalTime(arrivalTimeMs),
        forecast,
        hourlySeries: series,
      };
    });

    return {
      segments,
      isDemo: false,
      fallbackUsed: false,
    };
  } catch {
    return {
      segments: [],
      isDemo: false,
      fallbackUsed: true,
      errorMessage:
        "Live weather forecast could not be loaded right now. Please drive carefully and check local road signs.",
    };
  }
}
