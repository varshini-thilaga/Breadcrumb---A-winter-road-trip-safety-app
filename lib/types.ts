export type Language = "en" | "hi" | "ta";

export type MedicalNeed =
  | "asthma"
  | "heart"
  | "infant"
  | "elderly"
  | "diabetic";

export type VehicleType = "sedan" | "suv" | "truck" | "minivan" | "ev";

export type TripStatus =
  | "active"
  | "warning"
  | "escalated"
  | "stranded"
  | "dispatched";

export interface PacketSummary {
  responderSummary: string;
  familySummary: string;
  medicalAdvice: string;
  generatedBy: "gemini" | "template";
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface TripLocation extends Coordinates {
  label: string;
  updatedAt?: number;
}

export interface RouteSegmentMidpoint {
  index: number;
  lat: number;
  lng: number;
  distanceFromStartKm: number;
}

export interface RouteData {
  coordinates: [number, number][]; // [lat, lng] pairs for Leaflet Polyline
  distanceKm: number;
  durationMin: number;
  segmentMidpoints: RouteSegmentMidpoint[];
  provider: "ors" | "osrm" | "demo";
}

export type SafeStopType = "fuel" | "hospital" | "shelter";

export interface SafeStop {
  id: string;
  type: SafeStopType;
  name: string;
  lat: number;
  lng: number;
  distanceFromRouteKm?: number;
}

export interface TripData {
  id: string;
  driverName: string;
  start: string;
  destination: string;
  startCoords?: Coordinates;
  destCoords?: Coordinates;
  route?: RouteData;
  safeStops?: SafeStop[];
  passengers: number;
  vehicleType: VehicleType;
  vehicleDescription: string;
  fuelLevel: number; // 0 to 100
  medicalNeeds: MedicalNeed[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  riskScore: number; // 0 to 100
  riskReasons: string[];
  lastCheckInAt: number; // epoch ms
  checkInIntervalMinutes: number;
  simulatedOffsetMinutes: number; // added by Demo Mode fast-forward
  status: TripStatus;
  location: TripLocation;
  rescuePacketSentAt?: number;
  worstTempC?: number;
  survivalHours?: number;
  packetSummary?: PacketSummary;
}

export interface ResponderTrip {
  id: string;
  driverName: string;
  start: string;
  destination: string;
  passengers: number;
  vehicleType: VehicleType;
  vehicleDescription: string;
  fuelLevel: number;
  medicalNeeds: MedicalNeed[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  lastCheckInLabel: string;
  minutesSilent: number;
  status: "stranded" | "escalated" | "warning" | "overdue" | "silent" | "dispatched";
  location: TripLocation;
  temperatureC: number;
  survivalHours?: number;
  routeSummary?: string;
}
