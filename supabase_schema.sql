-- Run this SQL in your Supabase project's SQL editor to create tables used by the app.

-- Submissions table
CREATE TABLE IF NOT EXISTS public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz DEFAULT now(),
  name text,
  electricity_kwh numeric,
  car_travel_km numeric,
  bike_travel_km numeric,
  flight_distance_km numeric,
  lpg_usage_kg numeric,
  total_emission_kg numeric
);

-- AI summary table for dynamic tabs (example)
-- For each dynamic tab (e.g., 'ai_summary'), create a table with a row_index column
CREATE TABLE IF NOT EXISTS public.ai_summary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  row_index integer UNIQUE,
  ai_summary text
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS submissions_name_idx ON public.submissions (lower(name));

-- Enable pgcrypto extension if not present (for gen_random_uuid)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
