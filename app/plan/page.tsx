"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Navigation,
  Users,
  Car,
  Fuel,
  HeartPulse,
  Phone,
  Check,
  Minus,
  Plus,
  ArrowRight,
  LocateFixed,
  Loader2,
  AlertCircle,
  Mountain,
} from "lucide-react";
import { useBreadcrumb } from "@/components/BreadcrumbProvider";
import { PlaceAutocompleteInput } from "@/components/PlaceAutocompleteInput";
import {
  calculateRiskScore,
  DEFAULT_TRIP,
  DEMO_MOUNTAIN_ROUTE,
  DEMO_SAFE_STOPS,
} from "@/lib/mockData";
import {
  pickBestPlacePair,
  pickClosestPlace,
  reverseGeocode,
  searchPlaces,
} from "@/lib/geocoding";
import { fetchDrivingRoute } from "@/lib/routing";
import { fetchSafeStopsNearRoute } from "@/lib/overpass";
import { upsertTripToSupabase } from "@/lib/supabase";
import { Coordinates, MedicalNeed, TripData, VehicleType } from "@/lib/types";

const VEHICLE_KEYS: VehicleType[] = ["sedan", "suv", "truck", "minivan", "ev"];
const MEDICAL_KEYS: MedicalNeed[] = [
  "asthma",
  "heart",
  "infant",
  "elderly",
  "diabetic",
];

export default function PlanTripPage() {
  const router = useRouter();
  const { t, trip, setTrip, setHasPlannedTrip, setDemoMode } = useBreadcrumb();

  const [start, setStart] = useState(trip.start);
  const [destination, setDestination] = useState(trip.destination);
  const [startCoords, setStartCoords] = useState<Coordinates | undefined>(
    trip.startCoords
  );
  const [destCoords, setDestCoords] = useState<Coordinates | undefined>(
    trip.destCoords
  );

  const [passengers, setPassengers] = useState(trip.passengers);
  const [vehicleType, setVehicleType] = useState<VehicleType>(trip.vehicleType);
  const [fuelLevel, setFuelLevel] = useState(trip.fuelLevel);
  const [medicalNeeds, setMedicalNeeds] = useState<MedicalNeed[]>(
    trip.medicalNeeds
  );
  const [contactName, setContactName] = useState(trip.emergencyContactName);
  const [contactPhone, setContactPhone] = useState(trip.emergencyContactPhone);
  const [checkInInterval, setCheckInInterval] = useState<number>(
    trip.checkInIntervalMinutes || 60
  );

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const toggleMedical = (need: MedicalNeed) => {
    setMedicalNeeds((prev) =>
      prev.includes(need) ? prev.filter((item) => item !== need) : [...prev, need]
    );
  };

  const handleUseMyLocation = () => {
    setErrorMessage(null);
    if (!("geolocation" in navigator)) {
      setErrorMessage(t.locationDeniedError);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords: Coordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setStartCoords(coords);
        const label = await reverseGeocode(coords);
        setStart(label);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setErrorMessage(t.locationDeniedError);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleLoadDemoRoute = () => {
    setErrorMessage(null);
    setStart(DEFAULT_TRIP.start);
    setDestination(DEFAULT_TRIP.destination);
    setStartCoords(DEFAULT_TRIP.startCoords);
    setDestCoords(DEFAULT_TRIP.destCoords);
    setDemoMode(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const isDefaultDemoRoute =
        start.trim() === DEFAULT_TRIP.start &&
        destination.trim() === DEFAULT_TRIP.destination;

      let resolvedStart = startCoords;
      let resolvedDest = destCoords;
      let routeData = DEMO_MOUNTAIN_ROUTE;
      let safeStops = DEMO_SAFE_STOPS;

      if (!isDefaultDemoRoute) {
        if (!resolvedStart && !resolvedDest) {
          const [startMatches, destMatches] = await Promise.all([
            searchPlaces(start),
            searchPlaces(destination),
          ]);
          const bestPair = pickBestPlacePair(startMatches, destMatches);
          if (!bestPair) {
            setErrorMessage(t.routingError);
            setSubmitting(false);
            return;
          }
          resolvedStart = { lat: bestPair.start.lat, lng: bestPair.start.lng };
          resolvedDest = { lat: bestPair.dest.lat, lng: bestPair.dest.lng };
        } else if (!resolvedStart && resolvedDest) {
          const startMatches = await searchPlaces(start);
          const closest = pickClosestPlace(startMatches, resolvedDest);
          if (!closest) {
            setErrorMessage(t.routingError);
            setSubmitting(false);
            return;
          }
          resolvedStart = { lat: closest.lat, lng: closest.lng };
        } else if (resolvedStart && !resolvedDest) {
          const destMatches = await searchPlaces(destination);
          const closest = pickClosestPlace(destMatches, resolvedStart);
          if (!closest) {
            setErrorMessage(t.routingError);
            setSubmitting(false);
            return;
          }
          resolvedDest = { lat: closest.lat, lng: closest.lng };
        }

        if (!resolvedStart || !resolvedDest) {
          setErrorMessage(t.routingError);
          setSubmitting(false);
          return;
        }

        routeData = await fetchDrivingRoute(resolvedStart, resolvedDest);
        setDemoMode(false);

        try {
          safeStops = await fetchSafeStopsNearRoute(routeData.coordinates);
        } catch {
          safeStops = [];
        }
      }

      const { score, reasons } = calculateRiskScore({
        fuelLevel,
        vehicleType,
        medicalNeeds,
        passengers,
      });

      const initialLocation = resolvedStart ??
        DEFAULT_TRIP.startCoords ?? { lat: 39.7392, lng: -104.9903 };

      const newTripId = `TRIP-${Math.floor(1000 + Math.random() * 9000)}`;
      const newTrip: TripData = {
        ...trip,
        id: newTripId,
        start: start.trim() || DEFAULT_TRIP.start,
        destination: destination.trim() || DEFAULT_TRIP.destination,
        startCoords: resolvedStart,
        destCoords: resolvedDest,
        route: routeData,
        safeStops,
        passengers,
        vehicleType,
        vehicleDescription: t.vehicles[vehicleType],
        fuelLevel,
        medicalNeeds,
        emergencyContactName: contactName.trim() || "Emergency Contact",
        emergencyContactPhone: contactPhone.trim() || "(555) 000-0000",
        checkInIntervalMinutes: checkInInterval,
        riskScore: score,
        riskReasons: reasons,
        lastCheckInAt: Date.now(),
        simulatedOffsetMinutes: 0,
        status: "active",
        packetSummary: undefined,
        location: {
          lat: initialLocation.lat,
          lng: initialLocation.lng,
          label: start.trim() || DEFAULT_TRIP.start,
          updatedAt: Date.now(),
        },
      };

      setTrip(newTrip);
      setHasPlannedTrip(true);
      void upsertTripToSupabase(newTrip);
      router.push("/dashboard");
    } catch {
      setErrorMessage(t.routingError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-[#2B2327] dark:text-white">
            {t.planHeading}
          </h1>
          <p className="text-base sm:text-lg text-[#6D5B64] dark:text-[#CBB8C1] mt-1">
            {t.planSubheading}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadDemoRoute}
          className="inline-flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-2xl bg-[#E5C8A5]/60 hover:bg-[#E5C8A5] dark:bg-[#342B30] dark:hover:bg-[#44383F] text-[#2B2327] dark:text-[#E5C8A5] font-bold text-sm transition-colors cursor-pointer"
        >
          <Mountain className="w-4 h-4" />
          <span>{t.useDemoRouteBtn}</span>
        </button>
      </div>

      {/* Start & Destination with Nominatim Autocomplete + Use My Location */}
      <div className="bg-white dark:bg-[#231D21] rounded-3xl p-5 border border-[#E6D5DE] dark:border-[#3A3035] shadow-xs space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label className="flex items-center gap-2 text-lg font-bold text-[#2B2327] dark:text-white">
              <MapPin className="w-5 h-5 text-[#9E5B70]" />
              {t.startLabel}
            </label>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F0C5D5]/60 hover:bg-[#F0C5D5] dark:bg-[#3A3035] dark:hover:bg-[#4A3B42] text-[#2B2327] dark:text-[#F0C5D5] font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LocateFixed className="w-4 h-4" />
              )}
              <span>{locating ? t.locatingText : t.useMyLocationBtn}</span>
            </button>
          </div>

          <PlaceAutocompleteInput
            required
            value={start}
            onChangeText={(text) => {
              setStart(text);
              setStartCoords(undefined);
            }}
            onSelectPlace={(place) =>
              setStartCoords({ lat: place.lat, lng: place.lng })
            }
            placeholder={t.startPlaceholder}
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white mb-2">
            <Navigation className="w-5 h-5 text-sky-600" />
            {t.destLabel}
          </label>
          <PlaceAutocompleteInput
            required
            value={destination}
            onChangeText={(text) => {
              setDestination(text);
              setDestCoords(undefined);
            }}
            onSelectPlace={(place) =>
              setDestCoords({ lat: place.lat, lng: place.lng })
            }
            placeholder={t.destPlaceholder}
          />
        </div>
      </div>

      {/* Number of People */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-sm">
        <label className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white mb-3">
          <Users className="w-5 h-5 text-sky-600" />
          {t.peopleLabel}
        </label>
        <div className="flex items-center justify-between gap-4 max-w-xs">
          <button
            type="button"
            onClick={() => setPassengers((p) => Math.max(1, p - 1))}
            className="w-14 h-14 min-h-[56px] rounded-2xl bg-sky-100 hover:bg-sky-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sky-900 dark:text-white flex items-center justify-center font-bold cursor-pointer"
            aria-label="Decrease passengers"
          >
            <Minus className="w-6 h-6" />
          </button>
          <span className="text-3xl font-extrabold text-sky-950 dark:text-white">
            {passengers}
          </span>
          <button
            type="button"
            onClick={() => setPassengers((p) => Math.min(12, p + 1))}
            className="w-14 h-14 min-h-[56px] rounded-2xl bg-sky-100 hover:bg-sky-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sky-900 dark:text-white flex items-center justify-center font-bold cursor-pointer"
            aria-label="Increase passengers"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Vehicle Type */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-sm">
        <label className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white mb-3">
          <Car className="w-5 h-5 text-sky-600" />
          {t.vehicleLabel}
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {VEHICLE_KEYS.map((key) => {
            const selected = vehicleType === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setVehicleType(key)}
                className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 text-left font-bold text-base flex items-center justify-between transition-all cursor-pointer ${
                  selected
                    ? "border-sky-600 bg-sky-600 text-white shadow-sm"
                    : "border-sky-200 dark:border-slate-700 bg-sky-50/40 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-sky-400"
                }`}
              >
                <span>{t.vehicles[key]}</span>
                {selected && <Check className="w-5 h-5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Fuel Level */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Fuel className="w-5 h-5 text-sky-600" />
            {t.fuelLabel}
          </label>
          <span className="text-2xl font-extrabold text-sky-700 dark:text-sky-300">
            {fuelLevel}%
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={100}
          step={5}
          value={fuelLevel}
          onChange={(e) => setFuelLevel(Number(e.target.value))}
          className="w-full h-4 accent-sky-600 cursor-pointer"
        />
        <div className="grid grid-cols-4 gap-2 pt-1">
          {[25, 50, 75, 100].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setFuelLevel(val)}
              className={`min-h-[48px] rounded-xl font-bold text-sm border transition-colors cursor-pointer ${
                fuelLevel === val
                  ? "bg-sky-600 text-white border-sky-600"
                  : "bg-sky-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-sky-200 dark:border-slate-700"
              }`}
            >
              {val}%
            </button>
          ))}
        </div>
      </div>

      {/* Medical Needs */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-sm space-y-3">
        <div>
          <label className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <HeartPulse className="w-5 h-5 text-red-600" />
            {t.medicalLabel}
          </label>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {t.medicalHint}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MEDICAL_KEYS.map((need) => {
            const checked = medicalNeeds.includes(need);
            return (
              <button
                key={need}
                type="button"
                onClick={() => toggleMedical(need)}
                className={`min-h-[56px] px-4 py-3 rounded-2xl border-2 text-left font-bold text-base flex items-center gap-3 transition-all cursor-pointer ${
                  checked
                    ? "border-red-600 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-100"
                    : "border-sky-200 dark:border-slate-700 bg-sky-50/40 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                    checked
                      ? "bg-red-600 border-red-600 text-white"
                      : "border-slate-400 dark:border-slate-500"
                  }`}
                >
                  {checked && <Check className="w-4 h-4" />}
                </div>
                <span>{t.medicalOptions[need]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Emergency Contact */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-sky-200 dark:border-slate-800 shadow-sm space-y-4">
        <div>
          <label className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white mb-2">
            <Phone className="w-5 h-5 text-sky-600" />
            {t.contactNameLabel}
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-sky-50/50 dark:bg-slate-800 text-lg font-medium focus:outline-none focus:border-sky-600"
          />
        </div>
        <div>
          <label className="block text-lg font-bold text-slate-900 dark:text-white mb-2">
            {t.contactPhoneLabel}
          </label>
          <input
            type="tel"
            required
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="w-full min-h-[56px] px-4 py-3 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-sky-50/50 dark:bg-slate-800 text-lg font-medium focus:outline-none focus:border-sky-600"
          />
        </div>

        {/* Check-In Interval */}
        <div className="pt-2">
          <label className="block text-lg font-bold text-slate-900 dark:text-white mb-2">
            Safety Check-In Interval
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[30, 60, 120].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setCheckInInterval(mins)}
                className={`min-h-[56px] rounded-2xl border-2 font-bold text-base transition-colors cursor-pointer ${
                  checkInInterval === mins
                    ? "bg-sky-600 text-white border-sky-600"
                    : "bg-sky-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-sky-200 dark:border-slate-700"
                }`}
              >
                {mins} min
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Plain-Language Error Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-red-100 dark:bg-red-950/60 border-2 border-red-500 text-red-900 dark:text-red-100 font-bold text-base flex items-start gap-3"
        >
          <AlertCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Primary Action */}
      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[60px] px-6 py-4 rounded-3xl bg-[#9E5B70] hover:bg-[#8C4D61] text-white font-extrabold text-xl shadow-md flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-70"
      >
        {submitting ? (
          <>
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>{t.checkingRouteText}</span>
          </>
        ) : (
          <>
            <span>{t.checkRouteBtn}</span>
            <ArrowRight className="w-6 h-6" />
          </>
        )}
      </button>
    </form>
  );
}
