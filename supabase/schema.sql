-- Breadcrumb Supabase Database Schema + Row Level Security + Realtime

-- 1. Trips table
create table if not exists public.trips (
  id text primary key,
  driver_name text not null default 'Driver',
  start_label text not null,
  dest_label text not null,
  start_lat double precision,
  start_lng double precision,
  dest_lat double precision,
  dest_lng double precision,
  route_json jsonb,
  safe_stops_json jsonb,
  vehicle_type text not null,
  vehicle_description text,
  passengers integer not null default 1,
  fuel_level integer not null default 50,
  medical_needs text[] not null default '{}',
  emergency_contact_name text not null,
  emergency_contact_phone text not null,
  check_in_interval_minutes integer not null default 60,
  risk_score integer not null default 25,
  risk_reasons text[] not null default '{}',
  status text not null default 'active'
    check (status in ('active', 'warning', 'escalated', 'stranded', 'dispatched')),
  last_check_in_at timestamptz not null default now(),
  last_lat double precision,
  last_lng double precision,
  last_location_label text,
  last_location_at timestamptz,
  worst_temp_c double precision default 0,
  survival_hours integer default 12,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Check-ins table
create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  trip_id text not null references public.trips(id) on delete cascade,
  status text not null default 'ok',
  lat double precision,
  lng double precision,
  note text,
  created_at timestamptz not null default now()
);

-- 3. Rescue packets table
create table if not exists public.rescue_packets (
  id uuid primary key default gen_random_uuid(),
  trip_id text not null references public.trips(id) on delete cascade,
  packet_json jsonb not null,
  responder_summary text not null,
  family_summary text not null,
  medical_advice text not null,
  created_at timestamptz not null default now()
);

-- Indexes for fast Trip Link & Responder View queries
create index if not exists idx_trips_status on public.trips(status);
create index if not exists idx_check_ins_trip_id on public.check_ins(trip_id, created_at desc);
create index if not exists idx_rescue_packets_trip_id on public.rescue_packets(trip_id, created_at desc);

-- Enable Row Level Security (RLS)
alter table public.trips enable row level security;
alter table public.check_ins enable row level security;
alter table public.rescue_packets enable row level security;

-- RLS Policies
-- Note: Breadcrumb supports no-login emergency contact Trip Links (/trip/[id])
-- and responder dispatch actions. In production, scope write policies to authenticated users.

-- Trips: public read (for shareable /trip/[id] & responder view), insert & update for trip updates/dispatch
create policy "Public read trips"
  on public.trips for select
  using (true);

create policy "Public insert trips"
  on public.trips for insert
  with check (true);

create policy "Public update trips"
  on public.trips for update
  using (true)
  with check (true);

-- Check-ins: public read & insert
create policy "Public read check_ins"
  on public.check_ins for select
  using (true);

create policy "Public insert check_ins"
  on public.check_ins for insert
  with check (true);

-- Rescue packets: public read & insert
create policy "Public read rescue_packets"
  on public.rescue_packets for select
  using (true);

create policy "Public insert rescue_packets"
  on public.rescue_packets for insert
  with check (true);

-- Enable Supabase Realtime for live Trip Link and Responder View updates
alter publication supabase_realtime add table public.trips;
alter publication supabase_realtime add table public.rescue_packets;
