-- DealCore database schema
-- Recreated from the code on 2026-12-22, because no schema was in GitHub.
-- IMPORTANT: compare this with the real Supabase project before running it.
-- If the tables already exist in Supabase, export the real schema and replace this file.
-- Row Level Security policies must be checked in Supabase before going live.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key,
  full_name text,
  email text,
  phone text,
  account_type text,
  language text default 'en',
  profile_photo text,
  is_private boolean default false,
  is_verified boolean default false,
  verification_document text,
  created_at timestamptz default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid references public.users(id) on delete cascade,
  title text not null,
  description text,
  category text,
  subcategory text,
  price numeric,
  price_type text,
  location_city text,
  location_region text,
  photos text[] default '{}',
  status text default 'active',
  created_at timestamptz default now()
);

create table if not exists public.buyer_preferences (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid references public.users(id) on delete cascade,
  category text,
  subcategory text,
  min_price numeric,
  max_price numeric,
  location_city text,
  keywords text[] default '{}',
  notification_frequency text,
  created_at timestamptz default now()
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete cascade,
  buyer_id uuid references public.users(id) on delete cascade,
  match_score int,
  is_notified boolean default false,
  created_at timestamptz default now(),
  unique (listing_id, buyer_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid references public.users(id) on delete cascade,
  receiver_id uuid references public.users(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete cascade,
  content text,
  is_read boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid references public.users(id) on delete cascade,
  following_id uuid references public.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique (follower_id, following_id)
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete cascade,
  content text,
  created_at timestamptz default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.users(id) on delete cascade,
  reported_listing_id uuid references public.listings(id) on delete cascade,
  reason text,
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  title text,
  body text,
  is_read boolean default false,
  created_at timestamptz default now()
);
