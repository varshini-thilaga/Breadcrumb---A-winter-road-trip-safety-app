"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { DICTIONARY, Dictionary } from "@/lib/i18n";
import { DEFAULT_TRIP, MOCK_RESPONDER_TRIPS } from "@/lib/mockData";
import { isValidCoordinates } from "@/lib/routing";
import {
  insertCheckInToSupabase,
  saveRescuePacketToSupabase,
  updateTripStatusInSupabase,
  upsertTripToSupabase,
} from "@/lib/supabase";
import {
  Language,
  PacketSummary,
  ResponderTrip,
  TripData,
  TripStatus,
} from "@/lib/types";

interface BreadcrumbContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Dictionary;
  darkMode: boolean;
  toggleDarkMode: () => void;
  demoMode: boolean;
  setDemoMode: (v: boolean) => void;
  trip: TripData;
  setTrip: React.Dispatch<React.SetStateAction<TripData>>;
  hasPlannedTrip: boolean;
  setHasPlannedTrip: (v: boolean) => void;
  responderTrips: ResponderTrip[];
  dispatchResponderTrip: (id: string) => void;
  checkInNow: () => void;
  fastForwardTwoHours: () => void;
  resetDemoTimer: () => void;
  markStranded: () => void;
  sendRescuePacket: () => void;
  escalateTrip: (worstTempC?: number, survivalHours?: number) => Promise<void>;
  setTripWarning: () => void;
  isOffline: boolean;
  hydrated: boolean;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);

const STORAGE_KEY = "breadcrumb_state_v1";
export const LAST_LOCATION_KEY = "breadcrumb_last_location_v1";
export const LAST_PACKET_KEY = "breadcrumb_last_packet_v1";

export function BreadcrumbProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [language, setLanguage] = useState<Language>("en");
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [trip, setTrip] = useState<TripData>(DEFAULT_TRIP);
  const [hasPlannedTrip, setHasPlannedTrip] = useState<boolean>(false);
  const [responderTrips, setResponderTrips] =
    useState<ResponderTrip[]>(MOCK_RESPONDER_TRIPS);
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.language) setLanguage(parsed.language);
        if (typeof parsed.darkMode === "boolean") setDarkMode(parsed.darkMode);
        if (typeof parsed.demoMode === "boolean") setDemoMode(parsed.demoMode);
        if (parsed.trip) setTrip(parsed.trip);
        if (typeof parsed.hasPlannedTrip === "boolean")
          setHasPlannedTrip(parsed.hasPlannedTrip);
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          language,
          darkMode,
          demoMode,
          trip,
          hasPlannedTrip,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [language, darkMode, demoMode, trip, hasPlannedTrip, hydrated]);

  // Save Last Known Location to localStorage every 30 seconds
  useEffect(() => {
    if (!hydrated) return;

    const saveLastLocation = () => {
      try {
        if (!isValidCoordinates(trip.location)) return;
        const payload = {
          lat: trip.location.lat,
          lng: trip.location.lng,
          label: trip.location.label,
          updatedAt: Date.now(),
        };
        localStorage.setItem(LAST_LOCATION_KEY, JSON.stringify(payload));
        setTrip((prev) => ({
          ...prev,
          location: {
            ...prev.location,
            updatedAt: payload.updatedAt,
          },
        }));
      } catch {
        // Ignore storage errors
      }
    };

    const interval = setInterval(saveLastLocation, 30000);
    return () => clearInterval(interval);
  }, [hydrated, trip.location.lat, trip.location.lng, trip.location.label]);

  // Watch browser GPS position during an active trip when not in Demo Mode
  // Only auto-start watchPosition if permission is already granted so we don't spam blocked prompts
  useEffect(() => {
    if (!hydrated || !hasPlannedTrip || demoMode) return;
    if (!("geolocation" in navigator)) return;

    let watchId: number | null = null;
    let cancelled = false;

    const startWatch = () => {
      if (cancelled) return;
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          if (!isValidCoordinates({ lat, lng })) return;
          setTrip((prev) => ({
            ...prev,
            location: {
              lat,
              lng,
              label:
                prev.location.label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
              updatedAt: Date.now(),
            },
          }));
        },
        () => {
          // Keep last known location if GPS permission is denied or unavailable
        },
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
      );
    };

    if ("permissions" in navigator && navigator.permissions.query) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          if (status.state === "granted") {
            startWatch();
          }
        })
        .catch(() => {
          // Ignore permissions API errors
        });
    }

    return () => {
      cancelled = true;
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [hydrated, hasPlannedTrip, demoMode]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [darkMode]);

  useEffect(() => {
    setIsOffline(!navigator.onLine);
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // SW registration failed silently in unsupported contexts
      });
    }
  }, []);

  const toggleDarkMode = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const checkInNow = useCallback(() => {
    setTrip((prev) => {
      const updated: TripData = {
        ...prev,
        lastCheckInAt: Date.now(),
        simulatedOffsetMinutes: 0,
        status: "active",
      };
      insertCheckInToSupabase(
        updated.id,
        updated.location.lat,
        updated.location.lng,
        "ok"
      );
      return updated;
    });
  }, []);

  const generateAndStoreRescuePacket = useCallback(
    async (
      targetTrip: TripData,
      nextStatus: TripStatus,
      worstTempC?: number,
      survivalHours?: number
    ) => {
      const effTemp = worstTempC ?? targetTrip.worstTempC ?? -8;
      const effSurvival = survivalHours ?? targetTrip.survivalHours ?? 12;

      let summary: PacketSummary;
      try {
        const res = await fetch("/api/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            driverName: targetTrip.driverName,
            route: `${targetTrip.start} to ${targetTrip.destination}`,
            locationLabel: targetTrip.location.label,
            lat: targetTrip.location.lat,
            lng: targetTrip.location.lng,
            vehicle: targetTrip.vehicleDescription,
            passengers: targetTrip.passengers,
            medicalNeeds: targetTrip.medicalNeeds,
            fuelLevel: targetTrip.fuelLevel,
            survivalHours: effSurvival,
            temperatureC: effTemp,
            lastCheckIn: new Date(targetTrip.lastCheckInAt).toLocaleString(),
            emergencyContactName: targetTrip.emergencyContactName,
          }),
        });
        summary = await res.json();
      } catch {
        summary = {
          responderSummary: `${targetTrip.driverName} (${targetTrip.passengers} passenger(s)) missed a check-in near ${targetTrip.location.label} along ${targetTrip.start} → ${targetTrip.destination}. Fuel is at ${targetTrip.fuelLevel}% (~${effSurvival} hrs warmth).`,
          familySummary: `${targetTrip.driverName} missed a safety check-in near ${targetTrip.location.label}. Responders have their exact GPS location and route details.`,
          medicalAdvice:
            "Stay inside the vehicle, clear snow from the tailpipe, and run the engine 10 minutes per hour.",
          generatedBy: "template",
        };
      }

      const finalTrip: TripData = {
        ...targetTrip,
        status: nextStatus,
        worstTempC: effTemp,
        survivalHours: effSurvival,
        rescuePacketSentAt: Date.now(),
        packetSummary: summary,
      };

      setTrip(finalTrip);
      try {
        localStorage.setItem(LAST_PACKET_KEY, JSON.stringify(finalTrip));
      } catch {
        // Ignore storage errors
      }

      await upsertTripToSupabase(finalTrip);
      await saveRescuePacketToSupabase(
        finalTrip.id,
        {
          id: finalTrip.id,
          driverName: finalTrip.driverName,
          route: `${finalTrip.start} → ${finalTrip.destination}`,
          location: finalTrip.location,
          vehicle: finalTrip.vehicleDescription,
          passengers: finalTrip.passengers,
          medicalNeeds: finalTrip.medicalNeeds,
          fuelLevel: finalTrip.fuelLevel,
          survivalHours: effSurvival,
          temperatureC: effTemp,
          lastCheckInAt: finalTrip.lastCheckInAt,
        },
        summary
      );
    },
    []
  );

  const escalateTrip = useCallback(
    async (worstTempC?: number, survivalHours?: number) => {
      await generateAndStoreRescuePacket(
        trip,
        "escalated",
        worstTempC,
        survivalHours
      );
    },
    [trip, generateAndStoreRescuePacket]
  );

  const setTripWarning = useCallback(() => {
    setTrip((prev) => {
      if (prev.status === "warning" || prev.status === "escalated" || prev.status === "stranded") {
        return prev;
      }
      updateTripStatusInSupabase(prev.id, "warning");
      return { ...prev, status: "warning" };
    });
  }, []);

  const fastForwardTwoHours = useCallback(() => {
    setTrip((prev) => {
      const next: TripData = {
        ...prev,
        simulatedOffsetMinutes: prev.simulatedOffsetMinutes + 120,
        status: "escalated",
        rescuePacketSentAt: Date.now(),
      };
      void generateAndStoreRescuePacket(next, "escalated");
      return next;
    });
  }, [generateAndStoreRescuePacket]);

  const resetDemoTimer = useCallback(() => {
    setTrip((prev) => {
      updateTripStatusInSupabase(prev.id, "active");
      return {
        ...prev,
        lastCheckInAt: Date.now(),
        simulatedOffsetMinutes: 0,
        status: "active",
      };
    });
  }, []);

  const markStranded = useCallback(() => {
    void generateAndStoreRescuePacket(trip, "stranded");
  }, [trip, generateAndStoreRescuePacket]);

  const sendRescuePacket = useCallback(() => {
    void generateAndStoreRescuePacket(trip, "stranded");
  }, [trip, generateAndStoreRescuePacket]);

  const dispatchResponderTrip = useCallback((id: string) => {
    void updateTripStatusInSupabase(id, "dispatched");
    setResponderTrips((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: "dispatched" } : item
      )
    );
  }, []);

  return (
    <BreadcrumbContext.Provider
      value={{
        language,
        setLanguage,
        t: DICTIONARY[language],
        darkMode,
        toggleDarkMode,
        demoMode,
        setDemoMode,
        trip,
        setTrip,
        hasPlannedTrip,
        setHasPlannedTrip,
        responderTrips,
        dispatchResponderTrip,
        checkInNow,
        fastForwardTwoHours,
        resetDemoTimer,
        markStranded,
        sendRescuePacket,
        escalateTrip,
        setTripWarning,
        isOffline,
        hydrated,
      }}
    >
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumb() {
  const ctx = useContext(BreadcrumbContext);
  if (!ctx) {
    throw new Error("useBreadcrumb must be used inside BreadcrumbProvider");
  }
  return ctx;
}
