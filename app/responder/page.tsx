"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  MapPin,
  Clock,
  Users,
  HeartPulse,
  FileText,
  CheckCircle2,
  ThermometerSnowflake,
  Flame,
  Radio,
} from "lucide-react";
import { useBreadcrumb } from "@/components/BreadcrumbProvider";
import { estimateWarmthHours } from "@/lib/mockData";
import {
  fetchEscalatedTripsFromSupabase,
  subscribeToEscalatedTrips,
} from "@/lib/supabase";
import { ResponderTrip } from "@/lib/types";

function computeUrgencyScore(item: ResponderTrip): number {
  if (item.status === "dispatched") return -1000;
  const survival =
    item.survivalHours ??
    estimateWarmthHours(item.fuelLevel, item.vehicleType);
  const medicalWeight = item.medicalNeeds.length * 25;
  const coldWeight = item.temperatureC < 0 ? Math.abs(item.temperatureC) * 2 : 0;
  const fuelUrgency = Math.max(0, 30 - survival) * 3;
  const statusBonus = item.status === "stranded" ? 40 : 20;
  return statusBonus + fuelUrgency + medicalWeight + coldWeight;
}

export default function ResponderPage() {
  const { t, trip, responderTrips, dispatchResponderTrip } = useBreadcrumb();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [liveSupabaseTrips, setLiveSupabaseTrips] = useState<ResponderTrip[]>(
    []
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const rows = await fetchEscalatedTripsFromSupabase();
      if (!cancelled) setLiveSupabaseTrips(rows);
    };

    load();
    const unsub = subscribeToEscalatedTrips(() => {
      void load();
    });

    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const userTripSilent =
    mounted &&
    (trip.status === "escalated" ||
      trip.status === "stranded" ||
      trip.status === "warning");

  const combinedTrips = useMemo(() => {
    const map = new Map<string, ResponderTrip>();

    for (const item of responderTrips) {
      map.set(item.id, item);
    }
    for (const item of liveSupabaseTrips) {
      map.set(item.id, item);
    }
    if (userTripSilent) {
      map.set(trip.id, {
        id: trip.id,
        driverName: trip.driverName,
        start: trip.start,
        destination: trip.destination,
        passengers: trip.passengers,
        vehicleType: trip.vehicleType,
        vehicleDescription: trip.vehicleDescription,
        fuelLevel: trip.fuelLevel,
        medicalNeeds: trip.medicalNeeds,
        emergencyContactName: trip.emergencyContactName,
        emergencyContactPhone: trip.emergencyContactPhone,
        lastCheckInLabel: new Date(trip.lastCheckInAt).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        }),
        minutesSilent: Math.max(1, trip.simulatedOffsetMinutes),
        status: trip.status === "stranded" ? "stranded" : "escalated",
        location: trip.location,
        temperatureC: trip.worstTempC ?? -8,
        survivalHours:
          trip.survivalHours ??
          estimateWarmthHours(trip.fuelLevel, trip.vehicleType),
      });
    }

    return Array.from(map.values()).sort(
      (a, b) => computeUrgencyScore(b) - computeUrgencyScore(a)
    );
  }, [responderTrips, liveSupabaseTrips, userTripSilent, trip]);

  const getBadgeClass = (status: string) => {
    switch (status) {
      case "stranded":
      case "escalated":
        return "bg-red-600 text-white";
      case "warning":
      case "overdue":
        return "bg-amber-600 text-white";
      case "dispatched":
        return "bg-green-600 text-white";
      default:
        return "bg-sky-700 text-white";
    }
  };

  const getStatusText = (status: string) => {
    if (status === "escalated") return "Escalated Alert";
    if (status === "warning") return "Warning (Overdue)";
    return (
      t.statusLabels[status as keyof typeof t.statusLabels] || status
    );
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-sky-950 dark:text-white flex items-center gap-2.5">
            <ShieldAlert className="w-8 h-8 text-amber-600" />
            {t.responderHeading}
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-300 mt-1">
            {t.responderSubheading}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 font-bold text-base">
          <Radio className="w-4 h-4 text-red-600" />
          <span>
            {t.responderSilentCount}: {combinedTrips.length} (Sorted by Urgency)
          </span>
        </div>
      </div>

      {/* Urgency-Sorted List of Silent / Escalated Trips */}
      <div className="space-y-4">
        {combinedTrips.map((item) => {
          const survivalHrs =
            item.survivalHours ??
            estimateWarmthHours(item.fuelLevel, item.vehicleType);
          const packetHref =
            item.id === trip.id
              ? "/rescue-packet"
              : `/rescue-packet?id=${item.id}`;

          return (
            <div
              key={item.id}
              className={`rounded-3xl bg-white dark:bg-slate-900 border-2 p-6 shadow-sm space-y-4 ${
                item.status === "dispatched"
                  ? "border-green-300 dark:border-green-900 opacity-85"
                  : item.status === "stranded" || item.status === "escalated"
                  ? "border-red-400 dark:border-red-800"
                  : "border-sky-200 dark:border-slate-800"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {item.id} • {item.start} → {item.destination}
                  </span>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {item.driverName}
                  </h2>
                </div>
                <span
                  className={`px-4 py-1.5 rounded-full text-sm font-extrabold ${getBadgeClass(
                    item.status
                  )}`}
                >
                  {getStatusText(item.status)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-base text-slate-700 dark:text-slate-300">
                <p className="flex items-center gap-2 font-semibold">
                  <MapPin className="w-5 h-5 text-sky-600 shrink-0" />
                  {item.location.label}
                </p>
                <p className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                  {t.responderLastSeen}: {item.lastCheckInLabel}
                </p>
                <p className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-sky-600 shrink-0" />
                  {item.passengers} • {item.vehicleDescription}
                </p>
                <p className="flex items-center gap-2 font-semibold">
                  <ThermometerSnowflake className="w-5 h-5 text-sky-600 shrink-0" />
                  {item.temperatureC}°C •{" "}
                  <Flame className="w-4 h-4 text-red-600" /> ~{survivalHrs} hrs
                  warmth ({item.fuelLevel}% fuel)
                </p>
              </div>

              {item.medicalNeeds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <HeartPulse className="w-5 h-5 text-red-600 shrink-0" />
                  {item.medicalNeeds.map((need) => (
                    <span
                      key={need}
                      className="px-3 py-1 rounded-full bg-red-100 dark:bg-red-900/40 text-red-900 dark:text-red-200 text-sm font-bold"
                    >
                      {t.medicalOptions[need]}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <Link
                  href={packetHref}
                  className="min-h-[56px] px-4 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors"
                >
                  <FileText className="w-5 h-5" />
                  <span>{t.responderViewPacket}</span>
                </Link>

                <button
                  type="button"
                  disabled={item.status === "dispatched"}
                  onClick={() => dispatchResponderTrip(item.id)}
                  className={`min-h-[56px] px-4 py-3 rounded-2xl font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    item.status === "dispatched"
                      ? "bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200 cursor-default"
                      : "bg-amber-500 hover:bg-amber-600 text-white"
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    {item.status === "dispatched"
                      ? t.responderDispatched
                      : t.responderDispatchBtn}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
