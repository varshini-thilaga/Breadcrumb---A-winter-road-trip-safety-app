<<<<<<< HEAD
# Breadcrumb — Winter Road-Trip Safety PWA

Breadcrumb is a plain-language, offline-ready winter road-trip safety app built with **Next.js (App Router)**, **Tailwind CSS**, **Leaflet + OpenStreetMap**, **Open-Meteo**, **Supabase**, and **Google Gemini**.

## Features
- **Plain-Language UI**: Large buttons (`min 56px`), high-contrast icy blue/white theme, Night Mode for night driving, and **English / Hindi / Tamil** language toggle.
- **Live Maps & Routing**: Client-side Leaflet + OpenStreetMap tiles, Photon + Nominatim place-name autocomplete, OSRM / OpenRouteService road routing, 20 km weather checkpoints, and Overpass Safe Stops (fuel, hospitals, shelters).
- **Open-Meteo Weather & Risk Engine**: Segment-by-segment green/amber/red route scoring matched to expected arrival time, plus **Best Time to Leave**, **Point of No Return**, **Survival Clock**, and **Pack List**.
- **Dead Man's Switch Safety Timer**: Configurable `30 / 60 / 120 min` check-in intervals (`Active -> Warning` with alarm + vibration `-> Escalated`) with Supabase Realtime updates to `/trip/[id]` and `/responder`.
- **Rescue Packet + Gemini AI**: One-page printable/shareable packet (Copy, Print/PDF, WhatsApp, SMS) with calm 3-sentence responder & family summaries and medical advice via `/api/summary`.
- **Offline Stranded Mode**: Service Worker (`public/sw.js`) caches Stranded Mode and `localStorage` caches the last GPS location and Rescue Packet.

---

## Setup Instructions

### 1. Install Dependencies & Run
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### 2. Configure `.env.local`
Create a file named `.env.local` in the project root (`e:\Breadcrumb\.env.local`) and paste your keys:

```env
# Supabase (public client keys)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

# Google Gemini (server-side only — never exposed to the browser)
GEMINI_API_KEY=your-gemini-api-key

# Optional: OpenRouteService key (falls back to public OSRM API if omitted)
NEXT_PUBLIC_ORS_KEY=your-ors-api-key
```

> **Note**: Breadcrumb works out of the box in **Demo Mode** even before you add Supabase or Gemini keys (it falls back to local state and template summaries).

### 3. Create Supabase Tables & RLS Policies
1. Open your Supabase project → **SQL Editor**.
2. Copy and run the full SQL from [`supabase/schema.sql`](supabase/schema.sql).
   - Creates `trips`, `check_ins`, and `rescue_packets` tables.
   - Enables Row Level Security (RLS) policies for shareable read-only `/trip/[id]` links and responder dispatch updates.
   - Enables **Supabase Realtime** on `trips` and `rescue_packets`.

---

## End-to-End Demo Script
1. **Home (`/`)**: Review the 3-step onboarding card, toggle Night Mode or Language (`English / हिन्दी / தமிழ்`), and tap **Plan My Trip**.
2. **Plan My Trip (`/plan`)**: Click **Load Sample Mountain Route** (or enter real places like `Palani` → `Coimbatore`), select medical needs (e.g. `Asthma`, `Elderly`), choose a check-in interval (`60 min`), and tap **Check My Route**.
3. **Trip Dashboard (`/dashboard`)**:
   - Inspect the color-coded route polyline (green/amber/red segments), click a segment popup, and view **Best Time to Leave**, **Point of No Return**, **Survival Clock**, and **Pack List**.
   - Tap **Share Trip Link** to copy `/trip/[id]` and open it in another tab to see the read-only emergency contact view.
4. **Simulate Missed Check-In**: Ensure **Demo Mode: ON** and tap **Fast-forward 2 hours**. The trip escalates immediately and auto-generates the Rescue Packet.
5. **Rescue Packet (`/rescue-packet`)**: View the map pin, GPS coordinates, Survival Clock, and Gemini/template summaries for responders, family, and medical needs. Test **Copy**, **Print / Save PDF**, or **WhatsApp / SMS**.
6. **Responder View (`/responder`)**: See the escalated trip sorted at the top by urgency alongside seeded silent trips, open its Rescue Packet, and tap **Mark Help Dispatched**.
=======
# Breadcrumb---A-winter-road-trip-safety-app
>>>>>>> c2e6c031c7ec7ef9b4467be77e74b822e0122f88
