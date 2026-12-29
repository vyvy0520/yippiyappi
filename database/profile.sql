-- Paste into Supabase: SQL Editor, then Run
alter table public.profiles add column if not exists avatar_path text;

-- You may change only your own name and picture
grant update (display_name, avatar_path) on public.profiles to authenticated;
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Friends may see each other's profile picture
drop policy if exists "see friends avatars" on storage.objects;
create policy "see friends avatars" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and exists (
    select 1 from public.profiles p
    join public.friendships f on f.friend_id = p.id and f.user_id = (select auth.uid())
    where p.avatar_path = objects.name and p.id::text = (storage.foldername(objects.name))[1]
  ));

notify pgrst, 'reload schema';
