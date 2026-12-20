import { computeSegmentMidpoints } from "./routing";
import { ResponderTrip, RouteData, SafeStop, TripData } from "./types";

export const DEMO_MOUNTAIN_COORDS: [number, number][] = [
  [39.7392, -104.9903], // Denver, CO
  [39.7347, -105.1522], // Lakewood
  [39.7261, -105.2211], // Golden
  [39.7425, -105.5136], // Idaho Springs
  [39.7661, -105.6119], // Dumont
  [39.7061, -105.6975], // Georgetown
  [39.6961, -105.7264], // Silver Plume
  [39.6781, -105.9102], // Eisenhower Tunnel / Loveland Pass area
  [39.6194, -106.0439], // Silverthorne
  [39.5744, -106.0975], // Frisco
  [39.4817, -106.0384], // Breckenridge, CO
];

export const DEMO_MOUNTAIN_ROUTE: RouteData = {
  coordinates: DEMO_MOUNTAIN_COORDS,
  distanceKm: 128.4,
  durationMin: 105,
  segmentMidpoints: computeSegmentMidpoints(DEMO_MOUNTAIN_COORDS, 20),
  provider: "demo",
};

export const DEMO_SAFE_STOPS: SafeStop[] = [
  {
    id: "demo-fuel-1",
    type: "fuel",
    name: "Idaho Springs Mountain Fuel",
    lat: 39.7435,
    lng: -105.5102,
  },
  {
    id: "demo-shelter-1",
    type: "shelter",
    name: "Georgetown Warming Center",
    lat: 39.7072,
    lng: -105.6951,
  },
  {
    id: "demo-hospital-1",
    type: "hospital",
    name: "St. Anthony Summit Medical Center",
    lat: 39.5892,
    lng: -106.0912,
  },
  {
    id: "demo-fuel-2",
    type: "fuel",
    name: "Frisco Alpine Gas & Store",
    lat: 39.5758,
    lng: -106.0955,
  },
];

export const DEFAULT_TRIP: TripData = {
  id: "TRIP-4082",
  driverName: "You (Active Driver)",
  start: "Denver, CO",
  destination: "Breckenridge, CO",
  startCoords: { lat: 39.7392, lng: -104.9903 },
  destCoords: { lat: 39.4817, lng: -106.0384 },
  route: DEMO_MOUNTAIN_ROUTE,
  safeStops: DEMO_SAFE_STOPS,
  passengers: 3,
  vehicleType: "suv",
  vehicleDescription: "Silver Subaru Outback (SUV / 4WD)",
  fuelLevel: 65,
  medicalNeeds: ["elderly"],
  emergencyContactName: "Priya Sharma",
  emergencyContactPhone: "(555) 234-8910",
  riskScore: 48,
  riskReasons: [
    "Snowfall expected along I-70 Mountain Pass",
    "Temperatures dropping below -8°C after sunset",
    "Cell signal may be weak near Eisenhower Tunnel",
  ],
  lastCheckInAt: Date.now() - 18 * 60 * 1000,
  checkInIntervalMinutes: 60,
  simulatedOffsetMinutes: 0,
  status: "active",
  location: {
    lat: 39.6781,
    lng: -105.9102,
    label: "I-70 Westbound, Mile Marker 216 (Near Silver Plume)",
  },
};

export const MOCK_RESPONDER_TRIPS: ResponderTrip[] = [
  {
    id: "TRIP-9104",
    driverName: "Margaret & Arthur Reed",
    start: "Bozeman, MT",
    destination: "West Yellowstone, MT",
    passengers: 2,
    vehicleType: "sedan",
    vehicleDescription: "White Toyota Camry (Sedan)",
    fuelLevel: 30,
    medicalNeeds: ["heart", "elderly"],
    emergencyContactName: "David Reed",
    emergencyContactPhone: "(555) 891-4420",
    lastCheckInLabel: "2 hours 15 mins ago",
    minutesSilent: 135,
    status: "stranded",
    location: {
      lat: 45.2846,
      lng: -111.2094,
      label: "US-191 South, Mile Marker 52 (Gallatin Canyon)",
    },
    temperatureC: -14,
  },
  {
    id: "TRIP-7731",
    driverName: "Carlos Mendez",
    start: "Flagstaff, AZ",
    destination: "Page, AZ",
    passengers: 4,
    vehicleType: "minivan",
    vehicleDescription: "Blue Honda Odyssey (Minivan)",
    fuelLevel: 45,
    medicalNeeds: ["infant", "asthma"],
    emergencyContactName: "Elena Mendez",
    emergencyContactPhone: "(555) 402-1198",
    lastCheckInLabel: "1 hour 40 mins ago",
    minutesSilent: 100,
    status: "overdue",
    location: {
      lat: 36.1352,
      lng: -111.3401,
      label: "US-89 North, Mile Marker 482 (Cedar Ridge)",
    },
    temperatureC: -6,
  },
  {
    id: "TRIP-5529",
    driverName: "Lakshmi Narayanan",
    start: "Burlington, VT",
    destination: "Stowe, VT",
    passengers: 1,
    vehicleType: "ev",
    vehicleDescription: "Dark Gray Hyundai Ioniq 5 (Electric)",
    fuelLevel: 22,
    medicalNeeds: ["diabetic"],
    emergencyContactName: "Karthik Narayanan",
    emergencyContactPhone: "(555) 773-6204",
    lastCheckInLabel: "1 hour 10 mins ago",
    minutesSilent: 70,
    status: "silent",
    location: {
      lat: 44.4654,
      lng: -72.6874,
      label: "VT-100 North, 4 miles south of Stowe",
    },
    temperatureC: -11,
  },
];

export function calculateRiskScore(params: {
  fuelLevel: number;
  vehicleType: string;
  medicalNeeds: string[];
  passengers: number;
}): { score: number; reasons: string[] } {
  let score = 25;
  const reasons: string[] = [];

  if (params.fuelLevel < 25) {
    score += 35;
    reasons.push("Low fuel or battery level (under 25%)");
  } else if (params.fuelLevel < 50) {
    score += 18;
    reasons.push("Moderate fuel level — plan a stop before the mountain pass");
  } else {
    reasons.push("Good fuel level for winter heating");
  }

  if (params.vehicleType === "sedan" || params.vehicleType === "ev") {
    score += 18;
    reasons.push(
      params.vehicleType === "ev"
        ? "Cold weather reduces electric battery range"
        : "2-wheel drive sedan may slip on icy hills"
    );
  }

  if (params.medicalNeeds.length > 0) {
    score += Math.min(22, params.medicalNeeds.length * 8);
    reasons.push("Passengers with medical or cold-sensitive needs on board");
  }

  if (params.passengers >= 4) {
    score += 5;
  }

  return {
    score: Math.min(98, Math.max(10, score)),
    reasons,
  };
}

export function estimateWarmthHours(fuelLevel: number, vehicleType: string): number {
  const baseHours = vehicleType === "ev" ? 18 : 26;
  return Math.max(1, Math.round((fuelLevel / 100) * baseHours));
}
