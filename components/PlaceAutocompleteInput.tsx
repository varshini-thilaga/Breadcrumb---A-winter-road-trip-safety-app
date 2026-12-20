"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapPin, Loader2 } from "lucide-react";
import { PlaceSuggestion, searchPlaces } from "@/lib/geocoding";

interface PlaceAutocompleteInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSelectPlace: (place: PlaceSuggestion) => void;
  placeholder?: string;
  required?: boolean;
}

export function PlaceAutocompleteInput({
  value,
  onChangeText,
  onSelectPlace,
  placeholder,
  required,
}: PlaceAutocompleteInputProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const skipNextSearch = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return;
    }

    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const results = await searchPlaces(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(results);
          setOpen(results.length > 0);
        }
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 650);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleSelect = (place: PlaceSuggestion) => {
    skipNextSearch.current = true;
    onChangeText(place.shortName);
    onSelectPlace(place);
    setOpen(false);
    setSuggestions([]);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          required={required}
          value={value}
          onChange={(e) => onChangeText(e.target.value)}
          onFocus={() => {
            if (suggestions.length > 0) setOpen(true);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full min-h-[56px] px-4 py-3 pr-10 rounded-2xl border-2 border-sky-200 dark:border-slate-700 bg-sky-50/50 dark:bg-slate-800 text-lg font-medium focus:outline-none focus:border-sky-600"
        />
        {loading && (
          <Loader2 className="w-5 h-5 text-sky-600 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-40 left-0 right-0 mt-1.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-sky-200 dark:border-slate-700 shadow-lg max-h-64 overflow-y-auto divide-y divide-sky-100 dark:divide-slate-800">
          {suggestions.map((place, idx) => (
            <li key={`${place.lat}-${place.lng}-${idx}`}>
              <button
                type="button"
                onClick={() => handleSelect(place)}
                className="w-full min-h-[56px] px-4 py-3 text-left hover:bg-sky-50 dark:hover:bg-slate-800 flex items-start gap-2.5 transition-colors cursor-pointer"
              >
                <MapPin className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-base text-slate-900 dark:text-white">
                    {place.shortName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {place.displayName}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
