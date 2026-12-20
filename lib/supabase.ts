import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  MedicalNeed,
  PacketSummary,
  ResponderTrip,
  TripData,
  TripStatus,
  VehicleType,
} from "./types";

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || !url.startsWith("http")) {
    return null;
  }

  if (!cachedClient) {
    cachedClient = createClient(url, anonKey);
  }
  return cachedClient;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseClient() !== null;
}

interface DbTripRow {
  id: string;
  driver_name: string;
  start_label: string;
  dest_label: string;
  start_lat: number | null;
  start_lng: number | null;
  dest_lat: number | null;
  dest_lng: number | null;
  route_json: TripData["route"] | null;
  safe_stops_json: TripData["safeStops"] | null;
  vehicle_type: string;
  vehicle_description: string | null;
  passengers: number;
  fuel_level: number;
  medical_needs: string[] | null;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  check_in_interval_minutes: number;
  risk_score: number;
  risk_reasons: string[] | null;
  status: TripStatus;
  last_check_in_at: string;
  last_lat: number | null;
  last_lng: number | null;
  last_location_label: string | null;
  last_location_at: string | null;
  worst_temp_c: number | null;
  survival_hours: number | null;
}

export function mapDbRowToTrip(row: DbTripRow): TripData {
  return {
    id: row.id,
    driverName: row.driver_name || "Driver",
    start: row.start_label,
    destination: row.dest_label,
    startCoords:
      row.start_lat !== null && row.start_lng !== null
        ? { lat: row.start_lat, lng: row.start_lng }
        : undefined,
    destCoords:
      row.dest_lat !== null && row.dest_lng !== null
        ? { lat: row.dest_lat, lng: row.dest_lng }
        : undefined,
    route: row.route_json ?? undefined,
    safeStops: row.safe_stops_json ?? undefined,
    passengers: row.passengers,
    vehicleType: (row.vehicle_type as VehicleType) || "suv",
    vehicleDescription: row.vehicle_description || row.vehicle_type,
    fuelLevel: row.fuel_level,
    medicalNeeds: (row.medical_needs as MedicalNeed[]) || [],
    emergencyContactName: row.emergency_contact_name,
    emergency_contact_phone: row.emergency_contact_phone,
    emergencyContactPhone: row.emergency_contact_phone,
    riskScore: row.risk_score,
    riskReasons: row.risk_reasons || [],
    lastCheckInAt: new Date(row.last_check_in_at).getTime(),
    checkInIntervalMinutes: row.check_in_interval_minutes,
    simulatedOffsetMinutes: 0,
    status: row.status,
    location: {
      lat: row.last_lat ?? row.start_lat ?? 0,
      lng: row.last_lng ?? row.start_lng ?? 0,
      label: row.last_location_label || row.start_label,
      updatedAt: row.last_location_at
        ? new Date(row.last_location_at).getTime()
        : undefined,
    },
    worstTempC: row.worst_temp_c ?? undefined,
    survivalHours: row.survival_hours ?? undefined,
  } as TripData;
}

export async function upsertTripToSupabase(trip: TripData): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;

  try {
    const { error } = await sb.from("trips").upsert({
      id: trip.id,
      driver_name: trip.driverName,
      start_label: trip.start,
      dest_label: trip.destination,
      start_lat: trip.startCoords?.lat ?? null,
      start_lng: trip.startCoords?.lng ?? null,
      dest_lat: trip.destCoords?.lat ?? null,
      dest_lng: trip.destCoords?.lng ?? null,
      route_json: trip.route ?? null,
      safe_stops_json: trip.safeStops ?? null,
      vehicle_type: trip.vehicleType,
      vehicle_description: trip.vehicleDescription,
      passengers: trip.passengers,
      fuel_level: trip.fuelLevel,
      medical_needs: trip.medicalNeeds,
      emergency_contact_name: trip.emergencyContactName,
      emergency_contact_phone: trip.emergencyContactPhone,
      check_in_interval_minutes: trip.checkInIntervalMinutes,
      risk_score: trip.riskScore,
      risk_reasons: trip.riskReasons,
      status: trip.status,
      last_check_in_at: new Date(trip.lastCheckInAt).toISOString(),
      last_lat: trip.location.lat,
      last_lng: trip.location.lng,
      last_location_label: trip.location.label,
      last_location_at: trip.location.updatedAt
        ? new Date(trip.location.updatedAt).toISOString()
        : new Date().toISOString(),
      worst_temp_c: trip.worstTempC ?? 0,
      survival_hours: trip.survivalHours ?? 12,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export async function insertCheckInToSupabase(
  tripId: string,
  lat: number,
  lng: number,
  status = "ok"
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;

  try {
    await sb.from("check_ins").insert({
      trip_id: tripId,
      status,
      lat,
      lng,
    });
    await sb
      .from("trips")
      .update({
        status: "active",
        last_check_in_at: new Date().toISOString(),
        last_lat: lat,
        last_lng: lng,
        last_location_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", tripId);
    return true;
  } catch {
    return false;
  }
}

export async function updateTripStatusInSupabase(
  tripId: string,
  status: TripStatus
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;

  try {
    const { error } = await sb
      .from("trips")
      .update({ status, updated_at: new Date().toISOString() })
      .eq("id", tripId);
    return !error;
  } catch {
    return false;
  }
}

export async function saveRescuePacketToSupabase(
  tripId: string,
  packetJson: Record<string, unknown>,
  summary: PacketSummary
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;

  try {
    const { error } = await sb.from("rescue_packets").insert({
      trip_id: tripId,
      packet_json: packetJson,
      responder_summary: summary.responderSummary,
      family_summary: summary.familySummary,
      medical_advice: summary.medicalAdvice,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function fetchTripFromSupabase(
  tripId: string
): Promise<TripData | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;

  try {
    const { data, error } = await sb
      .from("trips")
      .select("*")
      .eq("id", tripId)
      .single();
    if (error || !data) return null;

    const trip = mapDbRowToTrip(data as DbTripRow);

    const { data: packetRows } = await sb
      .from("rescue_packets")
      .select("responder_summary, family_summary, medical_advice")
      .eq("trip_id", tripId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (packetRows && packetRows.length > 0) {
      trip.packetSummary = {
        responderSummary: packetRows[0].responder_summary,
        familySummary: packetRows[0].family_summary,
        medicalAdvice: packetRows[0].medical_advice,
        generatedBy: "gemini",
      };
    }

    return trip;
  } catch {
    return null;
  }
}

export async function fetchEscalatedTripsFromSupabase(): Promise<
  ResponderTrip[]
> {
  const sb = getSupabaseClient();
  if (!sb) return [];

  try {
    const { data, error } = await sb
      .from("trips")
      .select("*")
      .in("status", ["escalated", "stranded", "warning", "dispatched"])
      .order("updated_at", { ascending: false })
      .limit(20);

    if (error || !data) return [];

    return (data as DbTripRow[]).map((row) => {
      const minsSilent = Math.max(
        1,
        Math.round(
          (Date.now() - new Date(row.last_check_in_at).getTime()) / 60000
        )
      );
      return {
        id: row.id,
        driverName: row.driver_name,
        start: row.start_label,
        destination: row.dest_label,
        passengers: row.passengers,
        vehicleType: (row.vehicle_type as VehicleType) || "suv",
        vehicleDescription: row.vehicle_description || row.vehicle_type,
        fuelLevel: row.fuel_level,
        medicalNeeds: (row.medical_needs as MedicalNeed[]) || [],
        emergencyContactName: row.emergency_contact_name,
        emergencyContactPhone: row.emergency_contact_phone,
        lastCheckInLabel: `${minsSilent} mins ago`,
        minutesSilent: minsSilent,
        status:
          row.status === "dispatched"
            ? "dispatched"
            : row.status === "stranded"
            ? "stranded"
            : row.status === "warning"
            ? "warning"
            : "escalated",
        location: {
          lat: row.last_lat ?? row.start_lat ?? 0,
          lng: row.last_lng ?? row.start_lng ?? 0,
          label: row.last_location_label || row.start_label,
        },
        temperatureC: row.worst_temp_c ?? -4,
        survivalHours: row.survival_hours ?? 10,
      };
    });
  } catch {
    return [];
  }
}

export function subscribeToTripChanges(
  tripId: string,
  onUpdate: (trip: TripData) => void
): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => {};

  const channel = sb
    .channel(`trip-${tripId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "trips",
        filter: `id=eq.${tripId}`,
      },
      (payload) => {
        if (payload.new) {
          onUpdate(mapDbRowToTrip(payload.new as DbTripRow));
        }
      }
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}

export function subscribeToEscalatedTrips(onChange: () => void): () => void {
  const sb = getSupabaseClient();
  if (!sb) return () => {};

  const channel = sb
    .channel("responder-trips-feed")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "trips",
      },
      () => {
        onChange();
      }
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}
