-- ============================================================
-- PLMTT SecurePass - Complete Database Setup Script
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- Step 1: Drop old table if it exists (clean slate)
DROP TABLE IF EXISTS public.passwords CASCADE;

-- Step 2: Create the passwords table
CREATE TABLE public.passwords (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       TEXT        NOT NULL,
  username    TEXT,
  password    TEXT,
  url         TEXT,
  notes       TEXT,
  category    TEXT        NOT NULL DEFAULT 'Other',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Step 3: Enable Row Level Security
ALTER TABLE public.passwords ENABLE ROW LEVEL SECURITY;

-- Step 4: RLS Policies (users can only access their own rows)
CREATE POLICY "Users can view their own passwords"
  ON public.passwords FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own passwords"
  ON public.passwords FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own passwords"
  ON public.passwords FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own passwords"
  ON public.passwords FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================
-- CATEGORIES TABLE
-- ============================================================

-- Drop if exists (clean slate)
DROP TABLE IF EXISTS public.categories CASCADE;

-- Create categories table (per-user, RLS-protected)
CREATE TABLE public.categories (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT        NOT NULL,
  position   INTEGER     NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (user_id, name)   -- no duplicate category names per user
);

-- Enable Row Level Security
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies for categories
CREATE POLICY "Users can view their own categories"
  ON public.categories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own categories"
  ON public.categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own categories"
  ON public.categories FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own categories"
  ON public.categories FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================
-- SEED DATA (only if your user_id is known)
-- Replace 'eaeef98e-3609-48dc-b12a-e1da553d49f1' with your actual user UUID
-- You can find it in Supabase Dashboard → Authentication → Users
-- ============================================================

-- Seed passwords (your existing entries)
INSERT INTO public.passwords (id, user_id, title, username, password, url, notes, category, created_at) VALUES
  (gen_random_uuid(), 'eaeef98e-3609-48dc-b12a-e1da553d49f1',
   'Shopify', 'plmttit@gmail.com', 'Plmttit@2020',
   'shopify.com', 'Main company eCommerce store admin account.', 'Plmtt Google Accounts',
   '2026-04-30 03:14:54.877708+00'),

  (gen_random_uuid(), 'eaeef98e-3609-48dc-b12a-e1da553d49f1',
   'Payable Sales', 'plmttit@gmail.com', 'A2830c6162',
   '', 'Internal payable sales account credentials.', 'Payable Sandbox',
   '2026-04-24 05:11:36.86866+00'),

  (gen_random_uuid(), 'eaeef98e-3609-48dc-b12a-e1da553d49f1',
   'Payable Vendor', 'viediri@gmail.com', 'aed348bbB6',
   '', 'Vendor portal login managed by viediri.', 'Payable Sandbox',
   '2026-04-24 04:34:56.448887+00'),

  (gen_random_uuid(), 'eaeef98e-3609-48dc-b12a-e1da553d49f1',
   'Elementor', 'plmttit@gmail.com', 'Tennakoon@2001',
   'elementor.com', 'Website builder pro license account.', 'Elementor Login',
   '2026-04-21 06:55:56.535705+00');

-- Seed categories for PLMTT user
INSERT INTO public.categories (user_id, name, position) VALUES
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Plmtt Google Accounts', 0),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Sunshine Google Accounts', 1),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'NAS Users', 2),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Synology Account', 3),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Factory Google Accounts', 4),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Oracle Cloud', 5),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Adobe Account', 6),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'SLT Main Router', 7),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Yahoo Accounts', 8),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Plmttit Apple Accounts', 9),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Ubuntu One Account', 10),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Microsoft Accounts', 11),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'SonicWall Firewall', 12),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'SonicWall Capture Client Management', 13),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'MEGA Drive', 14),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Terabox', 15),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Win PLMTT Dell Server', 16),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Firewall VPN', 17),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Dashboard Accounts', 18),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Backup Solution Account', 19),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Web Hosting Logins', 20),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Vby Gold Account', 21),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'SLT Portal Login', 22),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Tenable Nessus', 23),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Termius Account', 24),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'New Muthu Web Hosting', 25),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Muthukaruppanchettiar Web Hosting', 26),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Payable Sandbox', 27),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Elementor Login', 28),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'AWS Accounts', 29),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Sunshine Laptop Passwords', 30),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Ubuntu Account Login', 31),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Ubuntu Server Login', 32),
  ('eaeef98e-3609-48dc-b12a-e1da553d49f1', 'Development User', 33);

-- ============================================================
-- Verify setup
-- ============================================================
SELECT 'passwords' AS tbl, COUNT(*) AS rows FROM public.passwords
WHERE user_id = 'eaeef98e-3609-48dc-b12a-e1da553d49f1'
UNION ALL
SELECT 'categories' AS tbl, COUNT(*) AS rows FROM public.categories
WHERE user_id = 'eaeef98e-3609-48dc-b12a-e1da553d49f1';
