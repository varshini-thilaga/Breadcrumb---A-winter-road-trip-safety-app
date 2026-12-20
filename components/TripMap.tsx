"use client";

import dynamic from "next/dynamic";

export const TripMap = dynamic(() => import("./TripMapInner"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[320px] sm:h-[380px] rounded-2xl bg-sky-100/70 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 flex items-center justify-center text-sky-800 dark:text-sky-200 font-semibold">
      Loading map...
    </div>
  ),
});
