-- Chapter 23: The Hani Edit (Supabase Schema & RLS)
-- Run this SQL inside Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Board Configuration (single row edited by authenticated owner)
create table if not exists public.board_config (
  id text primary key default 'main',
  owner_id uuid references auth.users(id),
  chapter text not null default 'Chapter 23',
  title text not null default 'The Hani Edit',
  date_meta text not null default 'Edisi 23, 27 Januari 2027',
  subtitle text not null,
  hero_photo_url text not null default '/assets/hero-books-iced-americano.webp',
  hero_caption text not null default 'Iced Americano & Goddess Energy',
  monologue_date text not null default '27 Januari 2027',
  monologue_title text not null,
  monologue_paragraphs jsonb not null default '[]'::jsonb,
  monologue_signature text not null default 'Hani',
  voice_note_url text,
  updated_at timestamptz not null default now()
);

-- 2. Gallery Polaroids
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  photo_url text not null,
  caption text not null,
  tilt_deg text not null default '-2deg',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Gift Edit (Wishlist: 1 photo per item, anonymous claim toggle)
create table if not exists public.gift_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  note text not null default '',
  store_url text not null,
  photo_url text not null,
  is_claimed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. Love Notes (Guestbook)
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  author_name text not null default 'Anonim',
  message text not null,
  paper_style text not null default 'blush' check (paper_style in ('blush', 'burgundy', 'cream')),
  stamp text not null default 'cherry' check (stamp in ('cherry', 'bow', 'champagne', 'heart')),
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.board_config enable row level security;
alter table public.gallery_items enable row level security;
alter table public.gift_items enable row level security;
alter table public.wishes enable row level security;

-- Public Read Policies
create policy "Public read board_config" on public.board_config for select using (true);
create policy "Public read gallery_items" on public.gallery_items for select using (true);
create policy "Public read gift_items" on public.gift_items for select using (true);
create policy "Public read wishes" on public.wishes for select using (true);

-- Public Insert Policy for Guestbook Wishes (no login required)
create policy "Public insert wishes" on public.wishes for insert with check (char_length(trim(message)) between 1 and 240);

-- Owner Write Policies (authenticated single owner)
create policy "Owner update board_config" on public.board_config for update to authenticated using (true) with check (true);
create policy "Owner insert board_config" on public.board_config for insert to authenticated with check (true);
create policy "Owner manage gallery_items" on public.gallery_items for all to authenticated using (true) with check (true);
create policy "Owner manage gift_items" on public.gift_items for all to authenticated using (true) with check (true);
create policy "Owner delete wishes" on public.wishes for delete to authenticated using (true);

-- Secure Anonymous Gift Claim Toggle RPC (friends can toggle claim/unclaim without PIN or login,
-- while unable to modify gift name, photo, or store_url)
create or replace function public.toggle_gift_claim(target_gift_id uuid)
returns public.gift_items
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_row public.gift_items;
begin
  update public.gift_items
  set is_claimed = not is_claimed
  where id = target_gift_id
  returning * into updated_row;
  return updated_row;
end;
$$;

grant execute on function public.toggle_gift_claim(uuid) to anon, authenticated;

-- Storage Bucket for Owner Photo Uploads
insert into storage.buckets (id, name, public)
values ('board-media', 'board-media', true)
on conflict (id) do nothing;

create policy "Public view board-media" on storage.objects
  for select using (bucket_id = 'board-media');

create policy "Owner upload board-media" on storage.objects
  for insert to authenticated with check (bucket_id = 'board-media');

create policy "Owner delete board-media" on storage.objects
  for delete to authenticated using (bucket_id = 'board-media');

-- Enable Realtime for Live Wishes & Gift Claims
alter publication supabase_realtime add table public.gift_items;
alter publication supabase_realtime add table public.wishes;
