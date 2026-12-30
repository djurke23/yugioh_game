-- Yu-Gi-Oh! Duel Arena — Supabase PostgreSQL Schema (Phase 0 + Phase 3 + Phase 4)
-- Run this SQL inside Supabase Dashboard -> SQL Editor to enable Cloud Save, Auth, Decks & Match History.

create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'Duelista',
  gold integer not null default 1500,
  gems integer not null default 200,
  unlocked_characters text[] not null default array['yugi','kaiba','jaden'],
  character_xp jsonb not null default '{}'::jsonb,
  cleared_story_stages text[] not null default '{}',
  cleared_conquest_stages text[] not null default '{}',
  owned_cards jsonb not null default '{}'::jsonb,
  packs_opened integer not null default 0,
  custom_decks jsonb not null default '[]'::jsonb,
  wins integer not null default 0,
  losses integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.match_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null,
  format_id text not null,
  player_character text not null,
  opponent_name text not null,
  result text not null check (result in ('WIN', 'LOSS')),
  turns integer not null default 1,
  reason text,
  created_at timestamptz not null default now()
);

alter table public.player_profiles enable row level security;
alter table public.match_history enable row level security;

create policy "Users manage own profile"
  on public.player_profiles
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own match history"
  on public.match_history
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
