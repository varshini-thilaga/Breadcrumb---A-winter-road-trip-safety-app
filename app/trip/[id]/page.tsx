"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Clock,
  ShieldCheck,
  MapPin,
  FileText,
  Radio,
  Loader2,
} from "lucide-react";
import { useBreadcrumb } from "@/components/BreadcrumbProvider";
import { TripMap } from "@/components/TripMap";
import {
  fetchTripFromSupabase,
  subscribeToTripChanges,
} from "@/lib/supabase";
import { TripData } from "@/lib/types";

export default function PublicTripPage() {
  const params = useParams<{ id: string }>();
  const tripId = params?.id || "";
  const { trip: localTrip } = useBreadcrumb();

  const [tripData, setTripData] = useState<TripData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      const remote = await fetchTripFromSupabase(tripId);
      if (!cancelled) {
        if (remote) {
          setTripData(remote);
        } else if (localTrip.id === tripId || tripId) {
          setTripData(localTrip);
        }
        setLoading(false);
      }
    }

    load();

    const unsubscribe = subscribeToTripChanges(tripId, (updated) => {
      setTripData(updated);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [tripId, localTrip]);

  if (loading) {
    return (
      <div className="p-10 flex flex-col items-center justify-center gap-3 text-sky-800 dark:text-sky-200">
        <Loader2 className="w-8 h-8 animate-spin" />
        <p className="text-lg font-semibold">Loading live trip status...</p>
      </div>
    );
  }

  if (!tripData) {
    return (
      <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 text-center space-y-3">
        <h1 className="text-2xl font-bold">Trip not found</h1>
        <p className="text-slate-600 dark:text-slate-300">
          We could not find trip {tripId}. Please check the link or ask the
          driver to share it again.
        </p>
      </div>
    );
  }

  const riskLabel =
    tripData.riskScore < 35
      ? "Safe"
      : tripData.riskScore < 65
      ? "Be Careful"
      : "Dangerous";

  const statusBadgeColor =
    tripData.status === "escalated" || tripData.status === "stranded"
      ? "bg-red-600 text-white"
      : tripData.status === "warning"
      ? "bg-amber-500 text-white"
      : tripData.status === "dispatched"
      ? "bg-green-600 text-white"
      : "bg-sky-600 text-white";

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
            <Radio className="w-4 h-4 text-green-600" />
            Read-Only Emergency Contact View • {tripData.id}
          </div>
          <h1 className="text-3xl font-extrabold text-sky-950 dark:text-white mt-1">
            {tripData.start} → {tripData.destination}
          </h1>
        </div>
        <span
          className={`px-4 py-2 rounded-full text-sm font-extrabold uppercase ${statusBadgeColor}`}
        >
          {tripData.status}
        </span>
      </div>

      {/* Key Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300">
            <Clock className="w-4 h-4 text-sky-600" />
            Last Check-In
          </div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white">
            {new Date(tripData.lastCheckInAt).toLocaleString()}
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300">
            <ShieldCheck className="w-4 h-4 text-sky-600" />
            Route Risk Level
          </div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white">
            {riskLabel} ({tripData.riskScore}/100)
          </div>
        </div>
      </div>

      {/* Live Map */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
          <MapPin className="w-5 h-5 text-sky-600" />
          <span>
            Last Known Location: {tripData.location.label} (
            {tripData.location.lat.toFixed(4)},{" "}
            {tripData.location.lng.toFixed(4)})
          </span>
        </div>

        <TripMap
          route={tripData.route}
          startLabel={tripData.start}
          destLabel={tripData.destination}
          liveLocation={tripData.location}
          safeStops={tripData.safeStops}
          showSafeStops={true}
        />
      </div>

      {(tripData.status === "escalated" || tripData.status === "stranded") && (
        <Link
          href="/rescue-packet"
          className="w-full min-h-[60px] px-6 py-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-xl flex items-center justify-center gap-3 shadow-md transition-colors"
        >
          <FileText className="w-6 h-6" />
          <span>Open Full Rescue Packet</span>
        </Link>
      )}
    </div>
  );
}
