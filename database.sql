-- Terbol website database.
-- Paste ALL of this into Supabase > SQL Editor > New query, then click Run.
-- It is safe to run more than once: it does not delete your data.

-- 1. TABLES ---------------------------------------------------------------

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.news (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  title_ar text,
  category text not null check (category in ('Municipality', 'Agriculture')),
  content text not null,
  content_ar text,
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.activities (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  title_ar text,
  description text not null,
  description_ar text,
  activity_date date,
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.stores (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 200),
  name_ar text,
  type text not null,
  phone text,
  address text,
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  title_ar text,
  description text not null,
  description_ar text,
  place text not null,
  event_at timestamp not null, -- the local time in Terbol
  image_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  message text not null check (char_length(trim(message)) between 1 and 1000),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists comments_user_id_idx on public.comments (user_id);

-- One row = one user likes one thing. When the thing is deleted, its likes go too.
create table if not exists public.likes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  news_id bigint references public.news (id) on delete cascade,
  activity_id bigint references public.activities (id) on delete cascade,
  store_id bigint references public.stores (id) on delete cascade,
  event_id bigint references public.events (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(news_id, activity_id, store_id, event_id) = 1),
  unique (news_id, user_id),
  unique (activity_id, user_id),
  unique (store_id, user_id),
  unique (event_id, user_id)
);
create index if not exists likes_user_id_idx on public.likes (user_id);

-- 2. WHO IS AN ADMIN? -----------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- How many likes each thing has, and if the person looking liked it.
-- It gives only numbers, never who liked what.
create or replace function public.get_likes(kind text)
returns table (item_id bigint, total bigint, mine boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select l.item, count(*), coalesce(bool_or(l.user_id = (select auth.uid())), false)
  from (
    select user_id, case kind
      when 'news' then news_id
      when 'activities' then activity_id
      when 'stores' then store_id
      when 'events' then event_id
    end as item
    from public.likes
  ) l
  where l.item is not null
  group by l.item;
$$;

grant execute on function public.is_admin(), public.get_likes(text) to anon, authenticated;

-- 3. SECURITY -------------------------------------------------------------
-- "anon" is a visitor: can only read.
-- "authenticated" is a user who logged in: can also like, comment and add photos.
-- To publish or delete news, stores... the user must be in "admins".

alter table public.admins     enable row level security;
alter table public.news       enable row level security;
alter table public.activities enable row level security;
alter table public.stores     enable row level security;
alter table public.events     enable row level security;
alter table public.comments   enable row level security;
alter table public.likes      enable row level security;

revoke all on public.admins, public.news, public.activities, public.stores,
  public.events, public.comments, public.likes from anon, authenticated;

grant select on public.news, public.activities, public.stores,
  public.events, public.comments to anon, authenticated;
grant insert, update, delete on public.news, public.activities, public.stores,
  public.events to authenticated;

-- Users can fill in only the name and the message, never "approved" or "user_id".
grant insert (name, message) on public.comments to authenticated;
grant update (approved), delete on public.comments to authenticated;

grant select, delete on public.likes to authenticated;
grant insert (news_id, activity_id, store_id, event_id) on public.likes to authenticated;

do $$
declare t text;
begin
  foreach t in array array['news', 'activities', 'stores', 'events'] loop
    execute format('drop policy if exists "Everyone can read" on public.%I', t);
    execute format('drop policy if exists "Admins can add" on public.%I', t);
    execute format('drop policy if exists "Admins can change" on public.%I', t);
    execute format('drop policy if exists "Admins can delete" on public.%I', t);
    execute format('create policy "Everyone can read" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "Admins can add" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "Admins can change" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "Admins can delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

drop policy if exists "Read approved comments" on public.comments;
drop policy if exists "Users can send a comment" on public.comments;
drop policy if exists "Admins can approve" on public.comments;
drop policy if exists "Delete own comment or admin" on public.comments;
create policy "Read approved comments" on public.comments
  for select to anon, authenticated
  using (approved or user_id = (select auth.uid()) or (select public.is_admin()));
create policy "Users can send a comment" on public.comments
  for insert to authenticated with check (approved = false and user_id = (select auth.uid()));
create policy "Admins can approve" on public.comments
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Delete own comment or admin" on public.comments
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "See own likes" on public.likes;
drop policy if exists "Users can like" on public.likes;
drop policy if exists "Users can unlike" on public.likes;
create policy "See own likes" on public.likes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users can like" on public.likes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users can unlike" on public.likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- 4. IMAGES ---------------------------------------------------------------
-- Everyone can see the images. Only admins can add or delete them, except the
-- photos of the gallery (part 5). Max 5 MB.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Terbol admins see images" on storage.objects;
drop policy if exists "Terbol admins add images" on storage.objects;
drop policy if exists "Terbol admins delete images" on storage.objects;
create policy "Terbol admins see images" on storage.objects
  for select to authenticated using (bucket_id = 'images' and (select public.is_admin()));
create policy "Terbol admins add images" on storage.objects
  for insert to authenticated with check (bucket_id = 'images' and (select public.is_admin()));
create policy "Terbol admins delete images" on storage.objects
  for delete to authenticated using (bucket_id = 'images' and (select public.is_admin()));

-- 5. PHOTOS OF THE GALLERY ------------------------------------------------
-- Every user can add photos, and they appear right away. A user can delete
-- only their own photos. An admin can delete all of them.

create table if not exists public.photos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  image_path text not null unique,
  width integer not null check (width between 1 and 5000),
  height integer not null check (height between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists photos_user_id_idx on public.photos (user_id);

-- Maximum 20 photos per user in 24 hours, so nobody can fill the storage.
create or replace function public.can_add_photo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < 20
  from storage.objects
  where bucket_id = 'images'
    and name like 'gallery/' || (select auth.uid()) || '/%'
    and created_at > now() - interval '24 hours';
$$;
revoke execute on function public.can_add_photo() from public, anon;
grant execute on function public.can_add_photo() to authenticated;

alter table public.photos enable row level security;
revoke all on public.photos from anon, authenticated;
grant select on public.photos to anon, authenticated;
grant insert (image_path, width, height), delete on public.photos to authenticated;

drop policy if exists "Everyone can see photos" on public.photos;
drop policy if exists "Users can add photos" on public.photos;
drop policy if exists "Delete own photo or admin" on public.photos;
create policy "Everyone can see photos" on public.photos
  for select to anon, authenticated using (true);
-- The file must be in the folder of the user, and it must really exist.
create policy "Users can add photos" on public.photos
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and image_path like 'gallery/' || (select auth.uid()) || '/%'
    and exists (select 1 from storage.objects o where o.bucket_id = 'images' and o.name = image_path)
  );
create policy "Delete own photo or admin" on public.photos
  for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_admin()));

drop policy if exists "Terbol users see own photos" on storage.objects;
drop policy if exists "Terbol users add photos" on storage.objects;
drop policy if exists "Terbol users delete own photos" on storage.objects;
create policy "Terbol users see own photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'images' and name like 'gallery/' || (select auth.uid()) || '/%');
create policy "Terbol users add photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'images' and name like 'gallery/' || (select auth.uid()) || '/%'
    and (select public.can_add_photo()));
create policy "Terbol users delete own photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'images' and name like 'gallery/' || (select auth.uid()) || '/%');

-- 6. STRONGER SECURITY ----------------------------------------------------
-- An admin must also write the code from an app on the phone.
-- If an admin loses the phone, run this with the right email, then log in
-- and scan a new picture:
--   delete from auth.mfa_factors
--   where user_id = (select id from auth.users where email = 'PUT-THE-EMAIL-HERE');

create or replace function public.is_admin_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin_account() from public, anon;
grant execute on function public.is_admin_account() to authenticated;

-- "aal2" = the user wrote the password AND the code of the phone app.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- Maximum 10 comments per user in 24 hours.
create or replace function public.can_comment()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(*) < 10
  from public.comments
  where user_id = (select auth.uid()) and created_at > now() - interval '24 hours';
$$;
revoke execute on function public.can_comment() from public, anon;
grant execute on function public.can_comment() to authenticated;

alter policy "Users can send a comment" on public.comments
  with check (approved = false and user_id = (select auth.uid()) and (select public.can_comment()));
