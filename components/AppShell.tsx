"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MapPin,
  Moon,
  Sun,
  Home,
  WifiOff,
  Compass,
  AlertTriangle,
  ShieldAlert,
  Route,
} from "lucide-react";
import { useBreadcrumb } from "./BreadcrumbProvider";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import { Language } from "@/lib/types";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { language, setLanguage, t, darkMode, toggleDarkMode, isOffline } =
    useBreadcrumb();
  const pathname = usePathname();
  const isHome = pathname === "/";

  const navItems = [
    { href: "/", label: t.backHome, icon: Home },
    { href: "/plan", label: "Plan", icon: Route },
    { href: "/dashboard", label: "Trip", icon: Compass },
    { href: "/stranded", label: "SOS", icon: AlertTriangle },
    { href: "/responder", label: "Respond", icon: ShieldAlert },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F7] text-[#2B2327] dark:bg-[#191518] dark:text-[#F5ECEF] transition-colors">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6D5DE] dark:border-[#342B30] bg-white/90 dark:bg-[#221C20]/95 backdrop-blur print:hidden">
        <div className="max-w-2xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {!isHome ? (
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F0C5D5]/60 hover:bg-[#F0C5D5] dark:bg-[#342B30] dark:hover:bg-[#44383F] text-[#2B2327] dark:text-[#F5ECEF] font-bold text-sm transition-colors"
                aria-label={t.backHome}
              >
                <Home className="w-4 h-4" />
                <span>{t.backHome}</span>
              </Link>
            ) : (
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#EE6356] text-white flex items-center justify-center shadow-sm">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-extrabold text-lg tracking-tight text-[#2B2327] dark:text-white block leading-none">
                    {t.appName}
                  </span>
                  <span className="text-xs font-medium text-[#7A6670] dark:text-[#CBB8C1]">
                    {t.tagline}
                  </span>
                </div>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div
              className="inline-flex items-center rounded-2xl border border-[#E6D5DE] dark:border-[#3A3035] bg-[#FAF6F7] dark:bg-[#2B2327] p-1"
              role="group"
              aria-label="Language"
            >
              {(["en", "hi", "ta"] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    language === lang
                      ? "bg-[#D7A6B5] text-[#2B2327] shadow-xs"
                      : "text-[#6D5B64] dark:text-[#CBB8C1] hover:bg-[#E6D5DE]/50 dark:hover:bg-[#3A3035]"
                  }`}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>

            {/* Night Driving / Day Mode Toggle */}
            <button
              type="button"
              onClick={toggleDarkMode}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-[#E6D5DE] dark:border-[#3A3035] bg-white dark:bg-[#2B2327] text-[#2B2327] dark:text-[#E5C8A5] font-bold text-xs sm:text-sm hover:bg-[#FAF6F7] dark:hover:bg-[#342B30] transition-colors cursor-pointer"
              aria-label={darkMode ? t.dayMode : t.nightMode}
            >
              {darkMode ? (
                <>
                  <Sun className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.dayMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.nightMode}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Offline Banner */}
        {isOffline && (
          <div className="bg-[#E5C8A5] text-[#2B2327] px-4 py-2 text-center text-sm font-bold flex items-center justify-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{t.offlineBanner}</span>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-5 pb-24">
        {children}
      </main>

      {/* Bottom Mobile App Navigation Bar (inspired by reference UI) */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E6D5DE] dark:border-[#342B30] bg-white/95 dark:bg-[#221C20]/95 backdrop-blur print:hidden"
      >
        <div className="max-w-2xl mx-auto px-2 py-2 grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const isSos = item.href === "/stranded";

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-2xl text-xs font-bold transition-colors ${
                  active
                    ? isSos
                      ? "bg-[#EE6356]/15 text-[#D9473A] dark:text-[#F28C82]"
                      : "bg-[#F0C5D5]/55 text-[#2B2327] dark:bg-[#3A3035] dark:text-white"
                    : "text-[#7A6670] dark:text-[#B8A5AF] hover:bg-[#FAF6F7] dark:hover:bg-[#2B2327]"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
