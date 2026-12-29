-- Paste into Supabase: SQL Editor, then Run
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood text not null check (mood in ('happy','loved','calm','okay','sad','anxious','angry','tired')),
  content text not null check (char_length(content) between 1 and 10000),
  is_shared boolean not null default false,
  entry_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.entries enable row level security;
revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;

-- For now everyone sees only their own entries. Sharing is added with the feed.
create policy "read own" on public.entries for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own" on public.entries for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "edit own" on public.entries for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own" on public.entries for delete to authenticated using ((select auth.uid()) = user_id);
