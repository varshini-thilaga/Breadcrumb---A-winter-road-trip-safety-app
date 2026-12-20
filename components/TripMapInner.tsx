"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Coordinates, RouteData, SafeStop, SafeStopType } from "@/lib/types";
import { RiskColor, SegmentRisk } from "@/lib/risk";
import { haversineKm, leafletToCoordinates } from "@/lib/routing";

interface TripMapInnerProps {
  route?: RouteData;
  startLabel: string;
  destLabel: string;
  liveLocation?: Coordinates;
  safeStops?: SafeStop[];
  showSafeStops?: boolean;
  segmentRisks?: SegmentRisk[];
}

const RISK_HEX: Record<RiskColor, string> = {
  green: "#16a34a",
  amber: "#d97706",
  red: "#dc2626",
};

function splitPolylineByDistance(
  coords: [number, number][],
  segmentCount: number
): [number, number][][] {
  if (coords.length < 2 || segmentCount <= 1) return [coords];

  // Compute cumulative distance along polyline
  const cumDist: number[] = [0];
  for (let i = 1; i < coords.length; i++) {
    cumDist.push(
      cumDist[i - 1] +
        haversineKm(
          leafletToCoordinates(coords[i - 1]),
          leafletToCoordinates(coords[i])
        )
    );
  }
  const totalDist = cumDist[cumDist.length - 1];
  if (totalDist <= 0) return [coords];

  const chunks: [number, number][][] = [];
  let startIdx = 0;

  for (let s = 1; s <= segmentCount; s++) {
    const targetDist = (totalDist * s) / segmentCount;
    const chunk: [number, number][] = [coords[startIdx]];

    let i = startIdx + 1;
    while (i < coords.length && cumDist[i] <= targetDist) {
      chunk.push(coords[i]);
      i++;
    }
    if (i < coords.length) {
      chunk.push(coords[i]);
    }

    if (chunk.length >= 2) {
      chunks.push(chunk);
    }
    startIdx = Math.min(coords.length - 1, Math.max(startIdx, i - 1));
  }

  return chunks.length > 0 ? chunks : [coords];
}

function createPinIcon(bg: string, label: string) {
  return L.divIcon({
    className: "custom-breadcrumb-pin",
    html: `<div style="width:30px;height:30px;border-radius:9999px;background:${bg};color:#fff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;font-family:system-ui,sans-serif;">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function createSafeStopIcon(type: SafeStopType) {
  const styles: Record<SafeStopType, { bg: string; glyph: string }> = {
    fuel: { bg: "#d97706", glyph: "⛽" },
    hospital: { bg: "#dc2626", glyph: "✚" },
    shelter: { bg: "#0284c7", glyph: "🏠" },
  };
  const { bg, glyph } = styles[type];
  return L.divIcon({
    className: "custom-safestop-pin",
    html: `<div style="width:28px;height:28px;border-radius:10px;background:${bg};color:#fff;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;">${glyph}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createLiveGpsIcon() {
  return L.divIcon({
    className: "custom-live-gps",
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#16a34a;border:4px solid #ffffff;box-shadow:0 0 0 6px rgba(22,163,74,0.32);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function TripMapInner({
  route,
  startLabel,
  destLabel,
  liveLocation,
  safeStops = [],
  showSafeStops = true,
  segmentRisks = [],
}: TripMapInnerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once and clean up properly on unmount (React 19 Strict Mode safe)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      center: [39.7392, -104.9903],
      zoom: 9,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Update markers, polyline, midpoints, and Safe Stops whenever props change
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    const coords = route?.coordinates ?? [];
    if (coords.length >= 2) {
      if (segmentRisks.length > 0) {
        const chunks = splitPolylineByDistance(coords, segmentRisks.length);
        chunks.forEach((chunk, idx) => {
          const risk =
            segmentRisks[Math.min(idx, segmentRisks.length - 1)];
          const colorHex = RISK_HEX[risk.color];
          const popupHtml = `
            <div style="font-size:13px;max-width:240px;line-height:1.4;">
              <div style="font-weight:800;color:${colorHex};margin-bottom:4px;">
                Segment #${risk.segmentIndex + 1} (~${risk.distanceFromStartKm} km) • ${risk.label} (${risk.score}/100)
              </div>
              <div style="font-weight:600;margin-bottom:4px;">
                Arrival ~${risk.arrivalLabel} • ${Math.round(risk.forecast.temperatureC)}°C • Snow ${risk.forecast.snowfallCm} cm/h
              </div>
              <div style="margin-bottom:4px;">${risk.reason}</div>
              <div style="color:#334155;font-size:12px;"><strong>Tip:</strong> ${risk.action}</div>
            </div>
          `;
          L.polyline(chunk, {
            color: colorHex,
            weight: 6,
            opacity: 0.92,
          })
            .bindPopup(popupHtml)
            .addTo(layerGroup);
        });
      } else {
        L.polyline(coords, {
          color: "#0284c7",
          weight: 5,
          opacity: 0.9,
        }).addTo(layerGroup);
      }

      L.marker(coords[0], { icon: createPinIcon("#0284c7", "A") })
        .bindPopup(`<strong>Start:</strong> ${startLabel}`)
        .addTo(layerGroup);

      L.marker(coords[coords.length - 1], {
        icon: createPinIcon("#0f172a", "B"),
      })
        .bindPopup(`<strong>Destination:</strong> ${destLabel}`)
        .addTo(layerGroup);

      map.fitBounds(L.latLngBounds(coords), { padding: [28, 28] });
    } else if (liveLocation) {
      map.setView([liveLocation.lat, liveLocation.lng], 11);
    }

    // 20 km Segment Midpoints for Weather Phase
    route?.segmentMidpoints.forEach((mp, idx) => {
      const risk = segmentRisks[idx];
      const dotColor = risk ? RISK_HEX[risk.color] : "#0369a1";
      const popupHtml = risk
        ? `<div style="font-size:13px;max-width:230px;"><strong>Checkpoint #${mp.index + 1} (~${mp.distanceFromStartKm} km)</strong><br/>Arrival ~${risk.arrivalLabel} • ${Math.round(risk.forecast.temperatureC)}°C<br/>${risk.reason}</div>`
        : `Weather Checkpoint #${mp.index + 1} (~${mp.distanceFromStartKm} km)`;

      L.circleMarker([mp.lat, mp.lng], {
        radius: 5,
        color: "#ffffff",
        fillColor: dotColor,
        fillOpacity: 1,
        weight: 2,
      })
        .bindPopup(popupHtml)
        .addTo(layerGroup);
    });

    // Safe Stops Layer (Fuel, Hospital, Shelter)
    if (showSafeStops) {
      safeStops.forEach((stop) => {
        const distInfo =
          typeof stop.distanceFromRouteKm === "number"
            ? `<div style="color:#475569;font-size:12px;">~${stop.distanceFromRouteKm} km from route</div>`
            : "";
        L.marker([stop.lat, stop.lng], {
          icon: createSafeStopIcon(stop.type),
        })
          .bindPopup(
            `<div style="font-size:13px;"><strong style="text-transform:capitalize;">${stop.type}</strong><div>${stop.name}</div>${distInfo}</div>`
          )
          .addTo(layerGroup);
      });
    }

    // Live GPS Position Marker
    if (liveLocation) {
      L.marker([liveLocation.lat, liveLocation.lng], {
        icon: createLiveGpsIcon(),
      })
        .bindPopup(
          `<strong>Current Position</strong><div>${liveLocation.lat.toFixed(
            4
          )}, ${liveLocation.lng.toFixed(4)}</div>`
        )
        .addTo(layerGroup);
    }
  }, [
    route,
    startLabel,
    destLabel,
    liveLocation,
    safeStops,
    showSafeStops,
    segmentRisks,
  ]);

  return (
    <div
      ref={containerRef}
      className="w-full h-[320px] sm:h-[380px] rounded-2xl overflow-hidden border border-sky-200 dark:border-slate-700 z-0 relative"
    />
  );
}
