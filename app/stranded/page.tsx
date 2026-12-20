"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Flame,
  Wind,
  Car,
  Clock,
  Radio,
  BatteryLow,
  Send,
  ShieldAlert,
} from "lucide-react";
import { useBreadcrumb } from "@/components/BreadcrumbProvider";
import { estimateWarmthHours } from "@/lib/mockData";

const STEP_ICONS = [Car, Wind, Clock, Radio, BatteryLow];

export default function StrandedPage() {
  const router = useRouter();
  const { t, trip, setTrip, sendRescuePacket } = useBreadcrumb();

  const warmthHours = estimateWarmthHours(trip.fuelLevel, trip.vehicleType);

  const handleFuelChange = (val: number) => {
    setTrip((prev) => ({ ...prev, fuelLevel: val }));
  };

  const handleSendRescue = () => {
    sendRescuePacket();
    router.push("/rescue-packet");
  };

  return (
    <div className="space-y-6 pb-4">
      {/* Calm Rose-Glow Emergency Hero (inspired by reference screen 2) */}
      <section className="rounded-3xl bg-gradient-to-b from-white via-[#F0C5D5]/45 to-[#E5B4B5]/45 dark:from-[#231D21] dark:via-[#332329] dark:to-[#3A252A] border border-[#E5B4B5] dark:border-[#573A42] p-6 sm:p-8 text-center shadow-xs space-y-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2B2327] dark:text-white">
            {t.strandedHeading}
          </h1>
          <p className="text-base text-[#6D5B64] dark:text-[#DFC8D1] mt-1">
            {t.strandedSubheading}
          </p>
        </div>

        <div className="flex justify-center py-2">
          <button
            type="button"
            onClick={handleSendRescue}
            className="w-40 h-40 rounded-full bg-[#EE6356] hover:bg-[#E05245] text-white flex flex-col items-center justify-center sos-halo transition-transform active:scale-95 cursor-pointer px-4"
          >
            <Send className="w-7 h-7 mb-1.5" />
            <span className="text-sm font-extrabold leading-tight">
              {t.sendRescueBtn}
            </span>
          </button>
        </div>
      </section>

      {/* Tailpipe-Check Reminder Card */}
      <section className="rounded-3xl bg-white dark:bg-[#231D21] border-2 border-[#EE6356] p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-3 text-[#D9473A] dark:text-[#F28C82]">
          <ShieldAlert className="w-7 h-7 shrink-0" />
          <h2 className="text-lg sm:text-xl font-black uppercase tracking-wide">
            {t.tailpipeTitle}
          </h2>
        </div>
        <p className="text-base font-semibold text-[#2B2327] dark:text-[#F5ECEF] leading-relaxed">
          {t.tailpipeDesc}
        </p>
      </section>

      {/* Survival Clock */}
      <section className="rounded-3xl bg-[#E5C8A5]/45 dark:bg-[#2B2327] border border-[#E5C8A5] dark:border-[#4A3B30] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[#2B2327] dark:text-[#F5ECEF]">
            <Flame className="w-6 h-6 text-[#D9473A]" />
            <h2 className="text-lg font-extrabold">{t.survivalClockTitle}</h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#EE6356] text-white font-bold text-xs sm:text-sm">
            {trip.fuelLevel}% Fuel
          </span>
        </div>

        <div className="text-4xl font-black text-[#B83D32] dark:text-[#F28C82]">
          ~{warmthHours} {t.survivalHoursSuffix}
        </div>

        <p className="text-sm font-medium text-[#5C4C54] dark:text-[#CBB8C1]">
          {t.survivalNote}
        </p>

        <div className="pt-1 space-y-2">
          <label className="block text-sm font-bold text-[#2B2327] dark:text-[#F5ECEF]">
            {t.survivalFuelLabel} {trip.fuelLevel}%
          </label>
          <input
            type="range"
            min={5}
            max={100}
            step={5}
            value={trip.fuelLevel}
            onChange={(e) => handleFuelChange(Number(e.target.value))}
            className="w-full h-3 accent-[#EE6356] cursor-pointer"
          />
        </div>
      </section>

      {/* Step-by-Step Guide */}
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold text-[#2B2327] dark:text-white px-1">
          {t.guideTitle}
        </h2>
        <div className="space-y-3">
          {t.guideSteps.map((step, index) => {
            const Icon = STEP_ICONS[index] || Car;
            return (
              <div
                key={index}
                className="flex items-start gap-4 p-5 rounded-3xl bg-white dark:bg-[#231D21] border border-[#E6C3D3] dark:border-[#3A3035] shadow-xs"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#F0C5D5] dark:bg-[#443139] text-[#8C3F52] dark:text-[#F0C5D5] flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#2B2327] dark:text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C4C54] dark:text-[#CBB8C1] mt-1 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Send Rescue Packet Button */}
      <button
        type="button"
        onClick={handleSendRescue}
        className="w-full min-h-[60px] px-6 py-4 rounded-3xl bg-[#EE6356] hover:bg-[#E05245] text-white font-extrabold text-xl shadow-md flex items-center justify-center gap-3 transition-colors cursor-pointer"
      >
        <Send className="w-6 h-6" />
        <span>{t.sendRescueBtn}</span>
      </button>
    </div>
  );
}
