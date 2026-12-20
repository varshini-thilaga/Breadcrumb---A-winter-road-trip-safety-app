"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Printer,
  Copy,
  MapPin,
  Route,
  Car,
  Users,
  HeartPulse,
  Fuel,
  Clock,
  Phone,
  CheckCircle2,
  Flame,
  ThermometerSnowflake,
  MessageCircle,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import {
  LAST_LOCATION_KEY,
  LAST_PACKET_KEY,
  useBreadcrumb,
} from "@/components/BreadcrumbProvider";
import { TripMap } from "@/components/TripMap";
import { estimateWarmthHours } from "@/lib/mockData";
import { PacketSummary, TripData, TripLocation } from "@/lib/types";

function RescuePacketContent() {
  const searchParams = useSearchParams();
  const tripId = searchParams.get("id");
  const { t, trip, responderTrips } = useBreadcrumb();
  const [copied, setCopied] = useState(false);
  const [savedLocation, setSavedLocation] = useState<TripLocation | null>(null);
  const [cachedPacketTrip, setCachedPacketTrip] = useState<TripData | null>(
    null
  );
  const [summary, setSummary] = useState<PacketSummary | null>(null);

  useEffect(() => {
    try {
      const rawLoc = localStorage.getItem(LAST_LOCATION_KEY);
      if (rawLoc) setSavedLocation(JSON.parse(rawLoc));
      const rawPacket = localStorage.getItem(LAST_PACKET_KEY);
      if (rawPacket) setCachedPacketTrip(JSON.parse(rawPacket));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const matchedResponderTrip = tripId
    ? responderTrips.find((r) => r.id === tripId)
    : undefined;

  const activeSource = trip.rescuePacketSentAt ? trip : cachedPacketTrip ?? trip;
  const effectiveLocation = savedLocation ?? activeSource.location;
  const survivalHours =
    activeSource.survivalHours ??
    estimateWarmthHours(activeSource.fuelLevel, activeSource.vehicleType);
  const worstTempC = activeSource.worstTempC ?? -8;

  const packet = matchedResponderTrip
    ? {
        id: matchedResponderTrip.id,
        driverName: matchedResponderTrip.driverName,
        status:
          t.statusLabels[
            matchedResponderTrip.status as keyof typeof t.statusLabels
          ] || matchedResponderTrip.status,
        locationLabel: matchedResponderTrip.location.label,
        lat: matchedResponderTrip.location.lat,
        lng: matchedResponderTrip.location.lng,
        locationTimestamp: matchedResponderTrip.lastCheckInLabel,
        route: `${matchedResponderTrip.start} → ${matchedResponderTrip.destination}`,
        vehicle: matchedResponderTrip.vehicleDescription,
        passengers: matchedResponderTrip.passengers,
        medicalNeeds: matchedResponderTrip.medicalNeeds,
        fuelLevel: matchedResponderTrip.fuelLevel,
        survivalHours:
          matchedResponderTrip.survivalHours ??
          estimateWarmthHours(
            matchedResponderTrip.fuelLevel,
            matchedResponderTrip.vehicleType
          ),
        temperatureC: matchedResponderTrip.temperatureC,
        lastCheckIn: matchedResponderTrip.lastCheckInLabel,
        contact: `${matchedResponderTrip.emergencyContactName} — ${matchedResponderTrip.emergencyContactPhone}`,
        contactName: matchedResponderTrip.emergencyContactName,
        routeObj: undefined,
      }
    : {
        id: activeSource.id,
        driverName: activeSource.driverName,
        status:
          activeSource.status === "stranded"
            ? t.statusLabels.stranded
            : activeSource.status === "escalated"
            ? "Escalated Alert"
            : activeSource.status === "warning"
            ? "Warning (Overdue)"
            : "Active Trip",
        locationLabel: effectiveLocation.label,
        lat: effectiveLocation.lat,
        lng: effectiveLocation.lng,
        locationTimestamp: effectiveLocation.updatedAt
          ? new Date(effectiveLocation.updatedAt).toLocaleString()
          : new Date(activeSource.lastCheckInAt).toLocaleString(),
        route: `${activeSource.start} → ${activeSource.destination}`,
        vehicle:
          activeSource.vehicleDescription ||
          t.vehicles[activeSource.vehicleType],
        passengers: activeSource.passengers,
        medicalNeeds: activeSource.medicalNeeds,
        fuelLevel: activeSource.fuelLevel,
        survivalHours,
        temperatureC: worstTempC,
        lastCheckIn: new Date(activeSource.lastCheckInAt).toLocaleString(),
        contact: `${activeSource.emergencyContactName} — ${activeSource.emergencyContactPhone}`,
        contactName: activeSource.emergencyContactName,
        routeObj: activeSource.route,
      };

  // Auto-fetch Gemini/template summary if not already stored on the packet
  useEffect(() => {
    if (!matchedResponderTrip && activeSource.packetSummary) {
      setSummary(activeSource.packetSummary);
      return;
    }

    let cancelled = false;
    fetch("/api/summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driverName: packet.driverName,
        route: packet.route,
        locationLabel: packet.locationLabel,
        lat: packet.lat,
        lng: packet.lng,
        vehicle: packet.vehicle,
        passengers: packet.passengers,
        medicalNeeds: packet.medicalNeeds,
        fuelLevel: packet.fuelLevel,
        survivalHours: packet.survivalHours,
        temperatureC: packet.temperatureC,
        lastCheckIn: packet.lastCheckIn,
        emergencyContactName: packet.contactName,
      }),
    })
      .then((r) => r.json())
      .then((data: PacketSummary) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    matchedResponderTrip,
    activeSource.packetSummary,
    packet.driverName,
    packet.route,
    packet.locationLabel,
    packet.lat,
    packet.lng,
    packet.vehicle,
    packet.passengers,
    packet.medicalNeeds,
    packet.fuelLevel,
    packet.survivalHours,
    packet.temperatureC,
    packet.lastCheckIn,
    packet.contactName,
  ]);

  const medicalText =
    packet.medicalNeeds.length > 0
      ? packet.medicalNeeds.map((m) => t.medicalOptions[m]).join(", ")
      : t.packetFields.none;

  const plainSummaryText = [
    `BREADCRUMB RESCUE PACKET (${packet.id})`,
    `${t.packetFields.status}: ${packet.status}`,
    `${t.packetFields.location}: ${packet.locationLabel} (${packet.lat.toFixed(
      4
    )}, ${packet.lng.toFixed(4)}) @ ${packet.locationTimestamp}`,
    `${t.packetFields.route}: ${packet.route}`,
    `Weather: ${Math.round(packet.temperatureC)}°C`,
    `${t.packetFields.vehicle}: ${packet.vehicle}`,
    `${t.packetFields.passengers}: ${packet.passengers}`,
    `${t.packetFields.medical}: ${medicalText}`,
    `${t.packetFields.fuel}: ${packet.fuelLevel}% (~${packet.survivalHours} hrs warmth)`,
    `${t.packetFields.lastCheckIn}: ${packet.lastCheckIn}`,
    `${t.packetFields.contact}: ${packet.contact}`,
  ].join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainSummaryText);
    } catch {
      // Ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    plainSummaryText
  )}`;
  const smsUrl = `sms:?body=${encodeURIComponent(plainSummaryText)}`;

  const rows = [
    {
      icon: MapPin,
      label: t.packetFields.location,
      value: `${packet.locationLabel} (${packet.lat.toFixed(
        4
      )}, ${packet.lng.toFixed(4)}) • Saved: ${packet.locationTimestamp}`,
    },
    { icon: Route, label: t.packetFields.route, value: packet.route },
    {
      icon: ThermometerSnowflake,
      label: "Weather at Location",
      value: `${Math.round(packet.temperatureC)}°C`,
    },
    {
      icon: Flame,
      label: t.survivalClockTitle,
      value: `~${packet.survivalHours} ${t.survivalHoursSuffix}`,
    },
    { icon: Car, label: t.packetFields.vehicle, value: packet.vehicle },
    {
      icon: Users,
      label: t.packetFields.passengers,
      value: String(packet.passengers),
    },
    { icon: HeartPulse, label: t.packetFields.medical, value: medicalText },
    { icon: Fuel, label: t.packetFields.fuel, value: `${packet.fuelLevel}%` },
    {
      icon: Clock,
      label: t.packetFields.lastCheckIn,
      value: packet.lastCheckIn,
    },
    { icon: Phone, label: t.packetFields.contact, value: packet.contact },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Actions (hidden when printing) */}
      <div className="space-y-3 print:hidden">
        <div>
          <h1 className="text-3xl font-extrabold text-sky-950 dark:text-white">
            {t.packetHeading}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
            {t.packetSubheading}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[56px] px-4 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Printer className="w-5 h-5 shrink-0" />
            <span>{t.packetPrintBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[56px] px-4 py-3 rounded-2xl bg-white dark:bg-slate-800 border-2 border-sky-200 dark:border-slate-700 text-slate-900 dark:text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            {copied ? (
              <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
            ) : (
              <Copy className="w-5 h-5 shrink-0" />
            )}
            <span>{copied ? t.packetCopied : t.packetCopyBtn}</span>
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[56px] px-4 py-3 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            <span>WhatsApp</span>
          </a>

          <a
            href={smsUrl}
            className="min-h-[56px] px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm"
          >
            <MessageSquare className="w-5 h-5 shrink-0" />
            <span>SMS</span>
          </a>
        </div>
      </div>

      {/* Printable One-Page Sheet */}
      <article className="bg-white dark:bg-slate-900 print:bg-white print:text-black rounded-3xl border-2 border-slate-300 dark:border-slate-700 print:border-black p-6 sm:p-8 shadow-sm print:shadow-none space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-200 dark:border-slate-700 print:border-slate-400 pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400 print:text-black">
              BREADCRUMB EMERGENCY SUMMARY • {packet.id}
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white print:text-black mt-1">
              {packet.driverName}
            </h2>
          </div>
          <span className="px-4 py-2 rounded-full bg-red-600 text-white font-extrabold text-sm uppercase">
            {packet.status}
          </span>
        </div>

        {/* AI / Template Calm Summaries */}
        {summary && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 print:bg-slate-50 border border-sky-200 dark:border-sky-800 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-800 dark:text-sky-300 print:text-black">
                <Sparkles className="w-4 h-4" />
                Responder Summary (
                {summary.generatedBy === "gemini" ? "Gemini AI" : "Template"})
              </div>
              <p className="text-base font-semibold text-slate-900 dark:text-white print:text-black">
                {summary.responderSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-green-50 dark:bg-green-950/30 print:bg-slate-50 border border-green-200 dark:border-green-900 space-y-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-green-800 dark:text-green-300 print:text-black">
                  For Family Contact
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 print:text-black">
                  {summary.familySummary}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 print:bg-slate-50 border border-red-200 dark:border-red-900 space-y-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-red-800 dark:text-red-300 print:text-black">
                  Personalized Medical & Cold Advice
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 print:text-black">
                  {summary.medicalAdvice}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Map Pin (hidden in print if tiles don't load, visible on screen) */}
        <div className="print:hidden">
          <TripMap
            route={packet.routeObj}
            startLabel={packet.route}
            destLabel={packet.route}
            liveLocation={{ lat: packet.lat, lng: packet.lng }}
            showSafeStops={false}
          />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="p-4 rounded-2xl bg-sky-50/70 dark:bg-slate-800/70 print:bg-slate-50 border border-sky-200 dark:border-slate-700 print:border-slate-300"
              >
                <dt className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 print:text-slate-700">
                  <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 print:text-black" />
                  {row.label}
                </dt>
                <dd className="text-lg font-bold text-slate-900 dark:text-white print:text-black mt-1">
                  {row.value}
                </dd>
              </div>
            );
          })}
        </dl>
      </article>
    </div>
  );
}

export default function RescuePacketPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-lg font-semibold">Loading...</div>
      }
    >
      <RescuePacketContent />
    </Suspense>
  );
}
