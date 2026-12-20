import { SafeStop, VehicleType } from "./types";
import { HourlyWeatherPoint, SegmentWeather } from "./weather";

export type RiskColor = "green" | "amber" | "red";

export interface SegmentRisk {
  segmentIndex: number;
  distanceFromStartKm: number;
  lat: number;
  lng: number;
  arrivalLabel: string;
  score: number; // 0-100
  color: RiskColor;
  label: "Safe" | "Be Careful" | "Dangerous";
  reason: string;
  action: string;
  forecast: HourlyWeatherPoint;
}

export interface BestDepartureWindow {
  offsetHours: number;
  departureLabel: string;
  score: number;
  color: RiskColor;
  summary: string;
}

export interface PointOfNoReturnInfo {
  hasWarning: boolean;
  stopName: string;
  distanceFromStartKm: number;
  worstSegmentKm: number;
  message: string;
}

export interface RouteRiskAnalysis {
  overallScore: number;
  overallColor: RiskColor;
  overallLabel: "Safe" | "Be Careful" | "Dangerous";
  segments: SegmentRisk[];
  worstSegment: SegmentRisk | null;
  bestDeparture: BestDepartureWindow | null;
  pointOfNoReturn: PointOfNoReturnInfo | null;
  survivalHours: number;
  packList: string[];
}

export function getRiskColor(score: number): RiskColor {
  if (score < 35) return "green";
  if (score < 65) return "amber";
  return "red";
}

export function getRiskLabel(
  color: RiskColor
): "Safe" | "Be Careful" | "Dangerous" {
  if (color === "green") return "Safe";
  if (color === "amber") return "Be Careful";
  return "Dangerous";
}

/**
 * Transparent 0-100 risk score for a single hourly weather point, weighting
 * snowfall, low temperature, wind gusts, and low visibility.
 */
export function scoreWeatherPoint(
  w: HourlyWeatherPoint,
  arrivalLabel: string
): {
  score: number;
  color: RiskColor;
  label: "Safe" | "Be Careful" | "Dangerous";
  reason: string;
  action: string;
} {
  let score = 10;
  const reasons: string[] = [];

  // 1. Snowfall (cm/hr) — up to 40 pts
  if (w.snowfallCm >= 2.0) {
    score += 40;
    reasons.push(`Heavy snow expected around ${arrivalLabel}`);
  } else if (w.snowfallCm >= 0.5) {
    score += 24;
    reasons.push(`Moderate snow expected around ${arrivalLabel}`);
  } else if (w.snowfallCm > 0) {
    score += 12;
    reasons.push(`Light snow around ${arrivalLabel}`);
  } else if (w.precipitationMm >= 2 && w.temperatureC <= 2) {
    score += 22;
    reasons.push(`Freezing rain or sleet risk around ${arrivalLabel}`);
  }

  // 2. Low temperature (°C) — up to 22 pts
  if (w.temperatureC <= -10) {
    score += 22;
    reasons.push(`extreme cold (${Math.round(w.temperatureC)}°C)`);
  } else if (w.temperatureC <= -2) {
    score += 14;
    reasons.push(`freezing roads (${Math.round(w.temperatureC)}°C)`);
  } else if (w.temperatureC <= 2) {
    score += 6;
    reasons.push(`near-freezing (${Math.round(w.temperatureC)}°C)`);
  }

  // 3. Wind gusts (km/h) — up to 20 pts
  if (w.windGustsKmh >= 55) {
    score += 20;
    reasons.push(`strong wind gusts (${Math.round(w.windGustsKmh)} km/h)`);
  } else if (w.windGustsKmh >= 35) {
    score += 11;
    reasons.push(`gusty winds (${Math.round(w.windGustsKmh)} km/h)`);
  }

  // 4. Low visibility (meters) — up to 20 pts
  if (w.visibilityM <= 800) {
    score += 20;
    reasons.push("visibility very low");
  } else if (w.visibilityM <= 3000) {
    score += 11;
    reasons.push("reduced visibility");
  }

  const finalScore = Math.min(100, Math.max(5, Math.round(score)));
  const color = getRiskColor(finalScore);
  const label = getRiskLabel(color);

  const reason =
    reasons.length > 0
      ? reasons[0].charAt(0).toUpperCase() +
        reasons[0].slice(1) +
        (reasons.length > 1 ? `, ${reasons.slice(1).join(", ")}` : "")
      : `Clear winter conditions around ${arrivalLabel} (${Math.round(
          w.temperatureC
        )}°C)`;

  let action = "Normal winter driving. Keep headlights on.";
  if (color === "red") {
    action =
      "High risk: delay your trip or stop at the nearest safe town until weather clears.";
  } else if (color === "amber") {
    action =
      "Slow down, increase following distance, and watch for ice patches.";
  }

  return { score: finalScore, color, label, reason, action };
}

/**
 * Estimate Survival Clock hours at the worst forecast temperature.
 */
export function estimateWeatherSurvivalHours(
  fuelLevel: number,
  vehicleType: VehicleType,
  tempC: number
): number {
  const baseHours = vehicleType === "ev" ? 18 : 26;
  // Extreme cold reduces battery/fuel heating efficiency slightly
  const coldFactor = tempC <= -12 ? 0.78 : tempC <= -4 ? 0.88 : 1.0;
  return Math.max(1, Math.round((fuelLevel / 100) * baseHours * coldFactor));
}

/**
 * Auto-generate a plain-language pack list based on overall risk and passengers.
 */
export function generatePackList(
  overallColor: RiskColor,
  passengers: number,
  minTempC: number
): string[] {
  const items: string[] = [
    `${passengers} warm blanket${passengers > 1 ? "s" : ""} (1 per person)`,
    `${passengers * 2} bottles of drinking water`,
    "Charged phone power bank + car charger",
    "Flashlight with extra batteries",
  ];

  if (overallColor === "amber" || overallColor === "red" || minTempC <= 0) {
    items.push("Warm hats, gloves, and extra socks");
    items.push("High-energy snacks (nuts, granola bars)");
    items.push("Ice scraper & small snow shovel");
  }

  if (overallColor === "red") {
    items.push("First-aid kit & essential daily medications");
    items.push("Bright cloth or reflective triangle to signal for help");
  }

  return items;
}

/**
 * Evaluate departure times across the next 12 hours and suggest the safest window.
 */
function findBestDepartureWindow(
  rawSegments: SegmentWeather[],
  totalDistanceKm: number,
  routeDurationMin: number,
  baseDepartureMs: number
): BestDepartureWindow | null {
  if (rawSegments.length === 0) return null;

  const safeTotalKm = Math.max(1, totalDistanceKm);
  let bestWindow: BestDepartureWindow | null = null;

  for (const offsetHours of [0, 2, 4, 6, 8, 10, 12]) {
    const depMs = baseDepartureMs + offsetHours * 3600 * 1000;
    let maxSegScore = 0;

    for (const seg of rawSegments) {
      const ratio = Math.min(1, seg.distanceFromStartKm / safeTotalKm);
      const arrivalMs = depMs + ratio * routeDurationMin * 60 * 1000;
      const series = seg.hourlySeries;
      if (series.length === 0) continue;

      let closest = series[0];
      let bestDiff = Math.abs(new Date(series[0].timeIso).getTime() - arrivalMs);
      for (let i = 1; i < series.length; i++) {
        const diff = Math.abs(new Date(series[i].timeIso).getTime() - arrivalMs);
        if (diff < bestDiff) {
          bestDiff = diff;
          closest = series[i];
        }
      }

      const { score } = scoreWeatherPoint(closest, "");
      if (score > maxSegScore) maxSegScore = score;
    }

    const depLabel =
      offsetHours === 0
        ? "Leave Now"
        : `In ${offsetHours} hours (${new Date(depMs).toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
          })})`;

    if (!bestWindow || maxSegScore < bestWindow.score) {
      const color = getRiskColor(maxSegScore);
      bestWindow = {
        offsetHours,
        departureLabel: depLabel,
        score: maxSegScore,
        color,
        summary:
          offsetHours === 0
            ? "Leaving now is the safest option in the next 12 hours."
            : `Waiting ${offsetHours} hours lowers peak weather risk to ${maxSegScore}/100.`,
      };
    }
  }

  return bestWindow;
}

/**
 * Analyze all segments and produce overall risk + 4 unique features.
 */
export function analyzeRouteRisk(params: {
  weatherSegments: SegmentWeather[];
  safeStops: SafeStop[];
  totalDistanceKm: number;
  routeDurationMin: number;
  fuelLevel: number;
  vehicleType: VehicleType;
  passengers: number;
  baseRiskScore: number;
  departureTimeMs?: number;
}): RouteRiskAnalysis {
  const {
    weatherSegments,
    safeStops,
    totalDistanceKm,
    routeDurationMin,
    fuelLevel,
    vehicleType,
    passengers,
    baseRiskScore,
    departureTimeMs = 0,
  } = params;

  if (weatherSegments.length === 0) {
    const color = getRiskColor(baseRiskScore);
    return {
      overallScore: baseRiskScore,
      overallColor: color,
      overallLabel: getRiskLabel(color),
      segments: [],
      worstSegment: null,
      bestDeparture: null,
      pointOfNoReturn: null,
      survivalHours: estimateWeatherSurvivalHours(fuelLevel, vehicleType, 0),
      packList: generatePackList(color, passengers, 0),
    };
  }

  const scoredSegments: SegmentRisk[] = weatherSegments.map((seg) => {
    const res = scoreWeatherPoint(seg.forecast, seg.arrivalLabel);
    return {
      segmentIndex: seg.segmentIndex,
      distanceFromStartKm: seg.distanceFromStartKm,
      lat: seg.lat,
      lng: seg.lng,
      arrivalLabel: seg.arrivalLabel,
      score: res.score,
      color: res.color,
      label: res.label,
      reason: res.reason,
      action: res.action,
      forecast: seg.forecast,
    };
  });

  let worstSegment = scoredSegments[0];
  let sumScore = 0;
  let minTempC = scoredSegments[0].forecast.temperatureC;

  for (const seg of scoredSegments) {
    sumScore += seg.score;
    if (seg.score > worstSegment.score) worstSegment = seg;
    if (seg.forecast.temperatureC < minTempC) minTempC = seg.forecast.temperatureC;
  }

  const avgScore = sumScore / scoredSegments.length;
  // Blend worst weather segment (60%), average weather (25%), and vehicle/medical base (15%)
  const overallScore = Math.min(
    100,
    Math.round(worstSegment.score * 0.6 + avgScore * 0.25 + baseRiskScore * 0.15)
  );
  const overallColor = getRiskColor(overallScore);

  const bestDeparture = findBestDepartureWindow(
    weatherSegments,
    totalDistanceKm,
    routeDurationMin,
    departureTimeMs
  );

  // Point of No Return: last safe segment or safe stop before the worst weather segment
  let pointOfNoReturn: PointOfNoReturnInfo | null = null;
  if (worstSegment.score >= 35) {
    const safeBeforeWorst = scoredSegments.filter(
      (s) => s.segmentIndex < worstSegment.segmentIndex && s.score < 50
    );
    const lastSafeSeg =
      safeBeforeWorst.length > 0
        ? safeBeforeWorst[safeBeforeWorst.length - 1]
        : null;

    const firstStop = safeStops.length > 0 ? safeStops[0] : null;
    const stopName = firstStop
      ? firstStop.name
      : lastSafeSeg
      ? `Checkpoint ~${lastSafeSeg.distanceFromStartKm} km`
      : "Starting Town";
    const stopKm = lastSafeSeg ? lastSafeSeg.distanceFromStartKm : 0;

    pointOfNoReturn = {
      hasWarning: true,
      stopName,
      distanceFromStartKm: stopKm,
      worstSegmentKm: worstSegment.distanceFromStartKm,
      message: `Last safe place to stop or turn back before worse weather at ~${worstSegment.distanceFromStartKm} km: ${stopName}.`,
    };
  }

  const survivalHours = estimateWeatherSurvivalHours(
    fuelLevel,
    vehicleType,
    worstSegment.forecast.temperatureC
  );

  const packList = generatePackList(overallColor, passengers, minTempC);

  return {
    overallScore,
    overallColor,
    overallLabel: getRiskLabel(overallColor),
    segments: scoredSegments,
    worstSegment,
    bestDeparture,
    pointOfNoReturn,
    survivalHours,
    packList,
  };
}
