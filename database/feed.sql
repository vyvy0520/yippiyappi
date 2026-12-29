-- Paste into Supabase: SQL Editor, then Run. Create BOTH users first.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30)
);
create table if not exists public.friendships (
  user_id uuid not null references public.profiles (id) on delete cascade,
  friend_id uuid not null references public.profiles (id) on delete cascade,
  primary key (user_id, friend_id)
);

-- Add a profile for each user, and connect them as friends
insert into public.profiles (id, display_name)
  select id, initcap(left(split_part(email, '@', 1), 30)) from auth.users
  on conflict (id) do nothing;
insert into public.friendships (user_id, friend_id)
  select a.id, b.id from public.profiles a, public.profiles b where a.id <> b.id
  on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
revoke all on public.profiles, public.friendships from anon, authenticated;
grant select on public.profiles, public.friendships to authenticated;

drop policy if exists "see my friendships" on public.friendships;
create policy "see my friendships" on public.friendships for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "see me and friends" on public.profiles;
create policy "see me and friends" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select friend_id from public.friendships where user_id = (select auth.uid())));

drop policy if exists "read friends shared" on public.entries;
create policy "read friends shared" on public.entries for select to authenticated
  using (is_shared and user_id in (select friend_id from public.friendships where user_id = (select auth.uid())));

drop policy if exists "see friends shared photos" on storage.objects;
create policy "see friends shared photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (
    select 1 from public.entries e
    join public.friendships f on f.friend_id = e.user_id and f.user_id = (select auth.uid())
    where e.is_shared and objects.name = any (e.photos)
      and e.user_id::text = (storage.foldername(objects.name))[1]
  ));

notify pgrst, 'reload schema';

-- Check: you should see both names
select display_name from public.profiles;
