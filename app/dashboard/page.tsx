"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Map,
  ShieldCheck,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Share2,
  FastForward,
  RotateCcw,
  Snowflake,
  Siren,
  Fuel,
  HeartPulse,
  Home,
  LocateFixed,
  CloudSnow,
  Flame,
  Backpack,
  Compass,
  CalendarClock,
  Volume2,
  VolumeX,
  FileText,
} from "lucide-react";
import { useBreadcrumb } from "@/components/BreadcrumbProvider";
import { TripMap } from "@/components/TripMap";
import {
  DEFAULT_TRIP,
  DEMO_MOUNTAIN_ROUTE,
  DEMO_SAFE_STOPS,
} from "@/lib/mockData";
import {
  fetchRouteWeather,
  getDemoRouteWeather,
  RouteWeatherResult,
} from "@/lib/weather";
import { analyzeRouteRisk } from "@/lib/risk";

export default function DashboardPage() {
  const {
    t,
    trip,
    demoMode,
    setDemoMode,
    checkInNow,
    fastForwardTwoHours,
    resetDemoTimer,
    escalateTrip,
    setTripWarning,
  } = useBreadcrumb();

  const [now, setNow] = useState<number | null>(null);
  const [okFeedback, setOkFeedback] = useState(false);
  const [shareFeedback, setShareFeedback] = useState(false);
  const [showSafeStops, setShowSafeStops] = useState(true);
  const [alarmMuted, setAlarmMuted] = useState(false);

  const [weatherResult, setWeatherResult] = useState<RouteWeatherResult | null>(
    null
  );
  const [weatherLoading, setWeatherLoading] = useState(false);

  const activeRoute = demoMode
    ? DEMO_MOUNTAIN_ROUTE
    : trip.route ?? DEMO_MOUNTAIN_ROUTE;
  const activeSafeStops = demoMode
    ? DEMO_SAFE_STOPS
    : trip.safeStops ?? [];
  const activeStartLabel = demoMode ? DEFAULT_TRIP.start : trip.start;
  const activeDestLabel = demoMode ? DEFAULT_TRIP.destination : trip.destination;
  const activeLiveLocation = demoMode ? DEFAULT_TRIP.location : trip.location;

  useEffect(() => {
    let cancelled = false;

    if (demoMode) {
      setWeatherResult(
        getDemoRouteWeather(
          DEMO_MOUNTAIN_ROUTE.segmentMidpoints,
          DEMO_MOUNTAIN_ROUTE.distanceKm,
          DEMO_MOUNTAIN_ROUTE.durationMin
        )
      );
      setWeatherLoading(false);
      return;
    }

    setWeatherLoading(true);
    fetchRouteWeather(
      activeRoute.segmentMidpoints,
      activeRoute.distanceKm,
      activeRoute.durationMin
    ).then((res) => {
      if (!cancelled) {
        setWeatherResult(res);
        setWeatherLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [demoMode, activeRoute]);

  const riskAnalysis = useMemo(() => {
    return analyzeRouteRisk({
      weatherSegments: weatherResult?.segments ?? [],
      safeStops: activeSafeStops,
      totalDistanceKm: activeRoute.distanceKm,
      routeDurationMin: activeRoute.durationMin,
      fuelLevel: trip.fuelLevel,
      vehicleType: trip.vehicleType,
      passengers: trip.passengers,
      baseRiskScore: trip.riskScore,
      departureTimeMs: now ?? trip.lastCheckInAt,
    });
  }, [
    weatherResult,
    activeSafeStops,
    activeRoute.distanceKm,
    activeRoute.durationMin,
    trip.fuelLevel,
    trip.vehicleType,
    trip.passengers,
    trip.riskScore,
    now,
    trip.lastCheckInAt,
  ]);

  const fuelCount = activeSafeStops.filter((s) => s.type === "fuel").length;
  const hospitalCount = activeSafeStops.filter(
    (s) => s.type === "hospital"
  ).length;
  const shelterCount = activeSafeStops.filter(
    (s) => s.type === "shelter"
  ).length;

  useEffect(() => {
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(interval);
  }, []);

  const currentNow = now ?? trip.lastCheckInAt;
  const elapsedMinutes =
    Math.floor((currentNow - trip.lastCheckInAt) / 60000) +
    trip.simulatedOffsetMinutes;
  const remainingMinutes = trip.checkInIntervalMinutes - elapsedMinutes;
  const isEscalated =
    trip.status === "escalated" ||
    trip.status === "stranded" ||
    remainingMinutes <= -15;
  const isWarning =
    !isEscalated && (trip.status === "warning" || remainingMinutes <= 0);
  const isOverdue = isWarning || isEscalated;

  // Dead man's switch: auto-transition Active -> Warning -> Escalated
  useEffect(() => {
    if (now === null) return;
    if (remainingMinutes <= -15 && trip.status !== "escalated" && trip.status !== "stranded") {
      void escalateTrip(
        riskAnalysis.worstSegment?.forecast.temperatureC,
        riskAnalysis.survivalHours
      );
    } else if (remainingMinutes <= 0 && remainingMinutes > -15 && trip.status === "active") {
      setTripWarning();
    }
  }, [
    now,
    remainingMinutes,
    trip.status,
    escalateTrip,
    setTripWarning,
    riskAnalysis.worstSegment,
    riskAnalysis.survivalHours,
  ]);

  // Loud alarm + vibration during Warning grace period
  useEffect(() => {
    if (!isWarning || alarmMuted) return;

    const triggerAlarm = () => {
      try {
        if ("vibrate" in navigator) {
          navigator.vibrate([400, 200, 400]);
        }
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          gain.gain.setValueAtTime(0.15, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      } catch {
        // Ignore audio autoplay restrictions before user interaction
      }
    };

    triggerAlarm();
    const id = setInterval(triggerAlarm, 4000);
    return () => clearInterval(id);
  }, [isWarning, alarmMuted]);

  const formatMinutes = (mins: number) => {
    const abs = Math.abs(mins);
    const hrs = Math.floor(abs / 60);
    const rem = abs % 60;
    if (hrs > 0) return `${hrs}h ${rem}m`;
    return `${rem}m`;
  };

  const getRiskStyle = (score: number) => {
    if (score < 40) {
      return {
        label: t.riskSafe,
        badge: "bg-green-600 text-white",
        border: "border-green-300 dark:border-green-800",
        bg: "bg-green-50 dark:bg-green-950/30",
        text: "text-green-900 dark:text-green-200",
      };
    }
    if (score < 70) {
      return {
        label: t.riskCareful,
        badge: "bg-amber-600 text-white",
        border: "border-amber-300 dark:border-amber-800",
        bg: "bg-amber-50 dark:bg-amber-950/30",
        text: "text-amber-900 dark:text-amber-200",
      };
    }
    return {
      label: t.riskDangerous,
      badge: "bg-red-600 text-white",
      border: "border-red-300 dark:border-red-800",
      bg: "bg-red-50 dark:bg-red-950/30",
      text: "text-red-900 dark:text-red-200",
    };
  };

  const displayScore = riskAnalysis.overallScore;
  const riskStyle = getRiskStyle(displayScore);

  const handleImOk = () => {
    checkInNow();
    setAlarmMuted(false);
    setNow(Date.now());
    setOkFeedback(true);
    setTimeout(() => setOkFeedback(false), 3000);
  };

  const handleShareTrip = async () => {
    const shareUrl = `${window.location.origin}/trip/${trip.id}`;
    const shareText = `Breadcrumb Live Trip Link: ${activeStartLabel} to ${activeDestLabel}. Track status here: ${shareUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Breadcrumb Trip Link",
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
      }
    } catch {
      // Ignore user cancel
    }
    setShareFeedback(true);
    setTimeout(() => setShareFeedback(false), 3500);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header + Demo Mode Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-[#2B2327] dark:text-white">
          {t.dashHeading}
        </h1>

        {/* Demo Mode Toggle */}
        <div className="inline-flex items-center gap-2 bg-white dark:bg-[#231D21] border border-[#E6D5DE] dark:border-[#3A3035] rounded-2xl px-3 py-2 shadow-xs self-start">
          <button
            type="button"
            onClick={() => setDemoMode(!demoMode)}
            className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-colors cursor-pointer ${
              demoMode
                ? "bg-[#9E5B70] text-white"
                : "bg-[#E6D5DE]/60 dark:bg-[#342B30] text-[#2B2327] dark:text-[#CBB8C1]"
            }`}
          >
            {t.demoModeLabel}: {demoMode ? "ON" : "OFF"}
          </button>
          {demoMode && (
            <>
              <button
                type="button"
                onClick={fastForwardTwoHours}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5C8A5] hover:bg-[#DFBD93] text-[#2B2327] text-sm font-bold transition-colors cursor-pointer"
              >
                <FastForward className="w-4 h-4" />
                <span>{t.fastForwardBtn}</span>
              </button>
              {trip.simulatedOffsetMinutes > 0 && (
                <button
                  type="button"
                  onClick={resetDemoTimer}
                  className="p-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 cursor-pointer"
                  title={t.resetDemoBtn}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Warning / Escalated Alert Banner */}
      {isOverdue && (
        <div
          className={`p-5 rounded-3xl text-white shadow-lg space-y-3 border-2 ${
            isEscalated
              ? "bg-red-600 border-red-700"
              : "bg-amber-600 border-amber-700"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Siren className="w-8 h-8 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-xl font-extrabold">
                  {isEscalated
                    ? "Escalated: Rescue Packet Ready"
                    : "Warning: Check-In Overdue (Grace Period)"}
                </h2>
                <p className="text-base text-white/95 mt-1">
                  {isEscalated
                    ? "Check-in was missed. Your Rescue Packet has been generated and shared with responders."
                    : t.overdueBannerDesc}
                </p>
              </div>
            </div>
            {isWarning && (
              <button
                type="button"
                onClick={() => setAlarmMuted((m) => !m)}
                className="p-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white shrink-0 cursor-pointer"
                aria-label="Toggle alarm sound"
              >
                {alarmMuted ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/rescue-packet"
              className="inline-flex items-center justify-center gap-2 min-h-[56px] px-5 py-3 rounded-2xl bg-white text-red-700 font-extrabold text-lg hover:bg-red-50 transition-colors"
            >
              <FileText className="w-6 h-6" />
              <span>View Rescue Packet</span>
            </Link>
            <Link
              href="/stranded"
              className="inline-flex items-center justify-center gap-2 min-h-[56px] px-5 py-3 rounded-2xl bg-red-900/40 border border-white/40 text-white font-extrabold text-lg hover:bg-red-900/60 transition-colors"
            >
              <AlertTriangle className="w-6 h-6" />
              <span>{t.goToStrandedBtn}</span>
            </Link>
          </div>
        </div>
      )}

      {/* Check-In Timer + Big "I'm OK" Button */}
      <section className="bg-white dark:bg-[#231D21] rounded-3xl p-6 border border-[#E6D5DE] dark:border-[#3A3035] shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Clock
              className={`w-7 h-7 ${
                isOverdue ? "text-red-600" : "text-sky-600"
              }`}
            />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {t.checkInTitle}
            </h2>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-sm font-bold ${
              isOverdue
                ? "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200"
                : "bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200"
            }`}
          >
            {isOverdue ? t.checkInOverdue : t.checkInDueIn}{" "}
            {formatMinutes(remainingMinutes)}
          </span>
        </div>

        <p className="text-base text-slate-600 dark:text-slate-400">
          {t.lastCheckIn}: {formatMinutes(elapsedMinutes)} ago
        </p>

        <button
          type="button"
          onClick={handleImOk}
          className="w-full min-h-[68px] px-6 py-4 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-2xl shadow-md flex items-center justify-center gap-3 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-8 h-8" />
          <span>{t.imOkBtn}</span>
        </button>

        {okFeedback && (
          <p className="text-center font-bold text-green-700 dark:text-green-400 text-base">
            {t.imOkConfirmed}
          </p>
        )}
      </section>

      {/* Weather Fallback Notice */}
      {weatherResult?.fallbackUsed && weatherResult.errorMessage && (
        <div className="p-4 rounded-2xl bg-amber-100 dark:bg-amber-950/50 border-2 border-amber-400 text-amber-950 dark:text-amber-100 font-semibold text-base flex items-center gap-3">
          <CloudSnow className="w-6 h-6 text-amber-700 shrink-0" />
          <span>{weatherResult.errorMessage}</span>
        </div>
      )}

      {/* Risk Score Card (Overall + Worst Segment) */}
      <section
        className={`rounded-3xl p-6 border-2 ${riskStyle.border} ${riskStyle.bg} shadow-sm space-y-4`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className={`w-7 h-7 ${riskStyle.text}`} />
            <h2 className={`text-xl font-bold ${riskStyle.text}`}>
              {t.riskTitle}
            </h2>
          </div>
          <span
            className={`px-4 py-1.5 rounded-full text-base font-extrabold ${riskStyle.badge}`}
          >
            {riskStyle.label}
          </span>
        </div>

        <div className="flex items-baseline gap-2">
          <span className={`text-5xl font-black ${riskStyle.text}`}>
            {displayScore}
          </span>
          <span className={`text-lg font-bold opacity-80 ${riskStyle.text}`}>
            / 100
          </span>
          {weatherLoading && (
            <span className={`text-sm font-semibold ml-2 ${riskStyle.text}`}>
              (Checking weather...)
            </span>
          )}
        </div>

        {riskAnalysis.worstSegment && (
          <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-900/70 border border-black/10 dark:border-white/10 space-y-1">
            <div className="text-sm font-extrabold uppercase tracking-wide text-slate-700 dark:text-slate-300">
              Worst Segment (~{riskAnalysis.worstSegment.distanceFromStartKm} km • Arrival ~{riskAnalysis.worstSegment.arrivalLabel})
            </div>
            <p className="text-base font-bold text-slate-900 dark:text-white">
              {riskAnalysis.worstSegment.reason}
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {riskAnalysis.worstSegment.action}
            </p>
          </div>
        )}

        <ul className={`space-y-2 text-base font-medium ${riskStyle.text}`}>
          {trip.riskReasons.map((reason, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <Snowflake className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Four Weather & Safety Feature Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* 1. Best Time to Leave */}
        {riskAnalysis.bestDeparture && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border-2 border-sky-200 dark:border-slate-800 shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-bold text-lg">
              <CalendarClock className="w-6 h-6 shrink-0" />
              <h3>Best Time to Leave</h3>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {riskAnalysis.bestDeparture.departureLabel}
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {riskAnalysis.bestDeparture.summary}
            </p>
          </div>
        )}

        {/* 2. Point of No Return */}
        {riskAnalysis.pointOfNoReturn && (
          <div className="bg-amber-50 dark:bg-amber-950/30 rounded-3xl p-5 border-2 border-amber-300 dark:border-amber-800 shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 font-bold text-lg">
              <Compass className="w-6 h-6 shrink-0" />
              <h3>Point of No Return</h3>
            </div>
            <div className="text-xl font-extrabold text-amber-950 dark:text-white">
              {riskAnalysis.pointOfNoReturn.stopName}
            </div>
            <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
              {riskAnalysis.pointOfNoReturn.message}
            </p>
          </div>
        )}

        {/* 3. Survival Clock */}
        <div className="bg-red-50 dark:bg-red-950/30 rounded-3xl p-5 border-2 border-red-200 dark:border-red-900 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-bold text-lg">
            <Flame className="w-6 h-6 shrink-0" />
            <h3>{t.survivalClockTitle}</h3>
          </div>
          <div className="text-3xl font-black text-red-700 dark:text-red-300">
            ~{riskAnalysis.survivalHours} {t.survivalHoursSuffix}
          </div>
          <p className="text-sm font-medium text-red-900/90 dark:text-red-200">
            At {trip.fuelLevel}% fuel
            {riskAnalysis.worstSegment
              ? ` and ${Math.round(
                  riskAnalysis.worstSegment.forecast.temperatureC
                )}°C at the coldest segment`
              : ""}
            .
          </p>
        </div>

        {/* 4. Pack List */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border-2 border-sky-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-bold text-lg">
            <Backpack className="w-6 h-6 shrink-0" />
            <h3>Pack List ({trip.passengers} {trip.passengers === 1 ? "person" : "people"})</h3>
          </div>
          <ul className="space-y-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {riskAnalysis.packList.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Live Route Map & Safe Stops */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-sky-200 dark:border-slate-800 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Map className="w-6 h-6 text-sky-600" />
              {t.mapTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.mapSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowSafeStops((s) => !s)}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
              showSafeStops
                ? "bg-sky-600 text-white border-sky-600"
                : "bg-sky-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-sky-200 dark:border-slate-700"
            }`}
          >
            {t.safeStopsTitle}: {showSafeStops ? "ON" : "OFF"}
          </button>
        </div>

        {/* Route Summary Stats */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-sky-950 dark:text-sky-100 bg-sky-50 dark:bg-slate-800/80 px-4 py-3 rounded-2xl border border-sky-200 dark:border-slate-700">
          <span>
            {activeStartLabel} → {activeDestLabel}
          </span>
          <span className="text-sky-700 dark:text-sky-300">
            {activeRoute.distanceKm} km • ~{activeRoute.durationMin} min •{" "}
            {activeRoute.segmentMidpoints.length} {t.weatherSegmentsLabel}
          </span>
        </div>

        {/* Client-Only Leaflet Map */}
        <TripMap
          route={activeRoute}
          startLabel={activeStartLabel}
          destLabel={activeDestLabel}
          liveLocation={activeLiveLocation}
          safeStops={activeSafeStops}
          showSafeStops={showSafeStops}
          segmentRisks={riskAnalysis.segments}
        />

        {/* Safe Stops Legend & Live GPS Status */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200">
              <Fuel className="w-4 h-4" />
              {t.safeStopsFuel}: {fuelCount}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-100 dark:bg-red-900/40 text-red-900 dark:text-red-200">
              <HeartPulse className="w-4 h-4" />
              {t.safeStopsHospital}: {hospitalCount}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 dark:bg-sky-900/40 text-sky-900 dark:text-sky-200">
              <Home className="w-4 h-4" />
              {t.safeStopsShelter}: {shelterCount}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700 dark:text-green-400">
            <LocateFixed className="w-4 h-4" />
            <span>
              {t.liveGpsActive} ({activeLiveLocation.lat.toFixed(3)},{" "}
              {activeLiveLocation.lng.toFixed(3)})
            </span>
          </div>
        </div>
      </section>

      {/* Share Trip Link */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={handleShareTrip}
          className="w-full min-h-[56px] px-5 py-3.5 rounded-3xl bg-[#E6D5DE]/70 hover:bg-[#E6D5DE] dark:bg-[#2A2227] dark:hover:bg-[#3A3035] text-[#2B2327] dark:text-white font-bold text-lg border border-[#D7A6B5]/60 dark:border-[#44383F] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <Share2 className="w-5 h-5" />
          <span>{t.shareTripBtn}</span>
        </button>
        {shareFeedback && (
          <p className="text-center font-semibold text-sky-700 dark:text-sky-300 text-sm">
            {t.shareCopied}
          </p>
        )}
      </div>
    </div>
  );
}
