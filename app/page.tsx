"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  ShieldAlert,
  ArrowRight,
  Compass,
  HelpCircle,
  X,
  HeartHandshake,
} from "lucide-react";
import { useBreadcrumb } from "@/components/BreadcrumbProvider";

export default function HomePage() {
  const { t, hasPlannedTrip, trip } = useBreadcrumb();
  const [showGuide, setShowGuide] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="space-y-5">
      {/* Warm Human Header Card (inspired by reference screen 1) */}
      <section className="rounded-3xl bg-white dark:bg-[#231D21] border border-[#E6D5DE] dark:border-[#3A3035] p-5 shadow-xs flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2B2327] dark:text-white leading-tight">
            {t.homeTitle}
          </h1>
          <p className="text-sm sm:text-base text-[#6D5B64] dark:text-[#CBB8C1]">
            {t.homeSubtitle}
          </p>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E5B70] dark:text-[#F0C5D5] hover:underline pt-1 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>How Breadcrumb works (3 steps)</span>
          </button>
        </div>
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-[#F0C5D5] to-[#E5C8A5] text-[#2B2327] flex items-center justify-center shrink-0 shadow-xs">
          <HeartHandshake className="w-9 h-9 text-[#8C3F52]" />
        </div>
      </section>

      {/* Optional 3-Step Onboarding */}
      {showGuide && (
        <section className="rounded-3xl bg-[#F0C5D5]/30 dark:bg-[#2A2227] border border-[#E6C3D3] dark:border-[#44383F] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#2B2327] dark:text-white">
              3 simple steps for every winter drive
            </h2>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="p-1.5 rounded-xl text-[#6D5B64] hover:bg-white/60 dark:hover:bg-[#3A3035] cursor-pointer"
              aria-label="Hide guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-[#231D21] border border-[#E6D5DE] dark:border-[#3A3035]">
              <div className="font-extrabold text-[#9E5B70] dark:text-[#F0C5D5]">
                1. Plan & Check
              </div>
              <p className="text-[#5C4C54] dark:text-[#CBB8C1] mt-1">
                See green, amber, or red road weather before leaving.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-[#231D21] border border-[#E6D5DE] dark:border-[#3A3035]">
              <div className="font-extrabold text-[#9E5B70] dark:text-[#F0C5D5]">
                2. Tap &ldquo;I&rsquo;m OK&rdquo;
              </div>
              <p className="text-[#5C4C54] dark:text-[#CBB8C1] mt-1">
                Check in on the timer and share a live link with family.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/85 dark:bg-[#231D21] border border-[#E6D5DE] dark:border-[#3A3035]">
              <div className="font-extrabold text-[#9E5B70] dark:text-[#F0C5D5]">
                3. Auto Rescue
              </div>
              <p className="text-[#5C4C54] dark:text-[#CBB8C1] mt-1">
                Missed check-ins send your GPS & medical info to responders.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Centerpiece Circular SOS / I'm Stranded Button (like reference UI) */}
      <section className="rounded-3xl bg-white dark:bg-[#231D21] border border-[#E6D5DE] dark:border-[#3A3035] p-6 sm:p-8 shadow-xs flex flex-col items-center text-center space-y-5">
        <Link
          href="/stranded"
          className="w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-[#EE6356] hover:bg-[#E05245] text-white flex flex-col items-center justify-center sos-halo transition-transform active:scale-95"
        >
          <span className="text-3xl font-black tracking-wide">SOS</span>
          <span className="text-xs font-bold uppercase tracking-wider mt-1 opacity-95 px-3">
            {t.strandedTitle}
          </span>
        </Link>
        <p className="text-sm text-[#6D5B64] dark:text-[#CBB8C1] max-w-sm">
          {t.strandedDesc}
        </p>
      </section>

      {/* Active Trip Quick Resume */}
      {mounted && hasPlannedTrip && (
        <Link
          href="/dashboard"
          className="flex items-center justify-between gap-4 w-full min-h-[60px] px-5 py-4 rounded-3xl bg-[#E5C8A5] hover:bg-[#DFBD93] text-[#2B2327] shadow-xs transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/70 flex items-center justify-center shrink-0">
              <Compass className="w-6 h-6 text-[#2B2327]" />
            </div>
            <div className="text-left">
              <div className="font-extrabold text-base">{t.resumeTrip}</div>
              <div className="text-xs font-semibold text-[#5C4C54]">
                {trip.start} → {trip.destination}
              </div>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 shrink-0" />
        </Link>
      )}

      {/* Plan My Trip & Responder Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/plan"
          className="group flex items-center justify-between gap-3 p-5 rounded-3xl bg-[#E6D5DE]/55 dark:bg-[#2A2227] border border-[#D7A6B5]/60 dark:border-[#44383F] hover:bg-[#E6D5DE]/85 dark:hover:bg-[#342B30] transition-colors min-h-[104px]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-white dark:bg-[#231D21] text-[#9E5B70] dark:text-[#F0C5D5] flex items-center justify-center shrink-0 shadow-xs">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#2B2327] dark:text-white">
                {t.planTripTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4C54] dark:text-[#CBB8C1] mt-0.5 line-clamp-2">
                {t.planTripDesc}
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#7A6670] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          href="/responder"
          className="group flex items-center justify-between gap-3 p-5 rounded-3xl bg-[#E5C8A5]/45 dark:bg-[#2A2227] border border-[#E5C8A5] dark:border-[#44383F] hover:bg-[#E5C8A5]/70 dark:hover:bg-[#342B30] transition-colors min-h-[104px]"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-13 h-13 rounded-2xl bg-white dark:bg-[#231D21] text-[#9C6B3B] dark:text-[#E5C8A5] flex items-center justify-center shrink-0 shadow-xs">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#2B2327] dark:text-white">
                {t.responderTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#5C4C54] dark:text-[#CBB8C1] mt-0.5 line-clamp-2">
                {t.responderDesc}
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-[#7A6670] shrink-0 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
}
