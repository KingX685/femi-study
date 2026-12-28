-- Femi study app: the database. Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run again. Everything is locked so that a person can only reach their own things.

-- Her progress, courses, lessons and settings. One row for each document, kept as text.
create table if not exists public.femi_docs (
  user_id    uuid        not null references auth.users (id) on delete cascade,
  id         text        not null check (id ~ '^[a-z][A-Za-z0-9_.-]{0,99}$'),
  t          bigint      not null default 0,                 -- when it was changed on the phone
  j          text        not null check (octet_length(j) <= 900000),
  rev        integer     not null default 1,                 -- goes up by one with every save
  at         timestamptz not null default clock_timestamp(), -- when it was saved here
  primary key (user_id, id)
);
create index if not exists femi_docs_user_at on public.femi_docs (user_id, at);

-- Counts tries, so nobody can flood sign-ups, emails or Femi's free allowance. Only the functions can reach it.
create table if not exists public.femi_hits (
  what       text        not null check (char_length(what) <= 200),
  at         timestamptz not null default now()
);
create index if not exists femi_hits_what_at on public.femi_hits (what, at);

alter table public.femi_docs enable row level security;
alter table public.femi_hits enable row level security;

drop policy if exists "own docs" on public.femi_docs;
create policy "own docs" on public.femi_docs for select to authenticated using ((select auth.uid()) = user_id);

revoke all on public.femi_docs, public.femi_hits from anon, authenticated, public;
grant select on public.femi_docs to authenticated;            -- reading is direct, saving goes through femi_put below

-- Saves one document. If another phone saved it first, nothing is overwritten: the newer copy is handed back so the app can join the two.
create or replace function public.femi_put(p_id text, p_t bigint, p_j text, p_rev integer default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); old public.femi_docs; new_rev integer; new_at timestamptz;
begin
  if me is null then raise exception 'sign in first' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 7));
  select * into old from public.femi_docs d where d.user_id = me and d.id = p_id;
  if found then
    if old.rev is distinct from p_rev then return jsonb_build_object('rev', old.rev, 't', old.t, 'j', old.j); end if;
  elsif (select count(*) >= 6000 or coalesce(sum(pg_column_size(d.j)), 0) > 90000000 from public.femi_docs d where d.user_id = me) then
    raise exception 'space is full' using errcode = '54000'; -- one account cannot fill the whole free database
  end if;
  insert into public.femi_docs as d (user_id, id, t, j) values (me, p_id, p_t, p_j)
    on conflict (user_id, id) do update set t = excluded.t, j = excluded.j, rev = d.rev + 1, at = clock_timestamp()
    returning d.rev, d.at into new_rev, new_at;
  return jsonb_build_object('rev', new_rev, 'at', new_at);
end $$;
revoke execute on function public.femi_put(text, bigint, text, integer) from public, anon;
grant execute on function public.femi_put(text, bigint, text, integer) to authenticated;

-- "May this happen again?" Yes, at most `most` times in the last `secs` seconds.
create or replace function public.femi_allow(what text, most integer, secs integer) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(femi_allow.what, 0));
  delete from public.femi_hits h where h.at < now() - interval '2 days';
  select count(*) into n from public.femi_hits h where h.what = femi_allow.what and h.at > now() - make_interval(secs => femi_allow.secs);
  if n >= femi_allow.most then return false; end if;
  insert into public.femi_hits (what) values (femi_allow.what);
  return true;
end $$;
-- Gives one try back when the work failed through no fault of the person.
create or replace function public.femi_giveback(what text) returns void
language sql security definer set search_path = '' as $$
  delete from public.femi_hits h where h.ctid = (select x.ctid from public.femi_hits x where x.what = femi_giveback.what order by x.at desc limit 1);
$$;
revoke execute on function public.femi_allow(text, integer, integer), public.femi_giveback(text) from public, anon, authenticated;
grant execute on function public.femi_allow(text, integer, integer), public.femi_giveback(text) to service_role;

-- Which Gemini models to leave alone for a while, because they are used up or slow.
create or replace function public.femi_rest(what text, secs integer) returns void
language sql security definer set search_path = '' as $$
  insert into public.femi_hits (what, at) values ('rest:' || femi_rest.what, now() + make_interval(secs => femi_rest.secs));
$$;
create or replace function public.femi_resting() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct substr(h.what, 6)), '{}') from public.femi_hits h where h.what like 'rest:%' and h.at > now();
$$;
revoke execute on function public.femi_rest(text, integer), public.femi_resting() from public, anon, authenticated;
grant execute on function public.femi_rest(text, integer), public.femi_resting() to service_role;

-- "Delete my account" in the app: removes the login and, with it, every row above.
create or replace function public.femi_delete_me() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke execute on function public.femi_delete_me() from public, anon;
grant execute on function public.femi_delete_me() to authenticated;

-- Files. pics: pictures used inside her lessons. sound: pieces of a lecture, only while Femi turns them into words.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pics',  'pics',  false,  3145728, array['image/jpeg', 'image/png', 'image/webp']),
  ('sound', 'sound', false, 15728640, array['audio/mp3', 'audio/mpeg', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/m4a', 'audio/mp4', 'audio/flac'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.femi_room(b text) returns boolean -- so one person cannot fill the free gigabyte
language sql stable security definer set search_path = '' as $$
  select count(*) < case b when 'pics' then 2500 else 40 end from storage.objects o where o.bucket_id = b and o.name like (select auth.uid())::text || '/%';
$$;
revoke execute on function public.femi_room(text) from public, anon;
grant execute on function public.femi_room(text) to authenticated;

drop policy if exists "femi: look" on storage.objects;
create policy "femi: look" on storage.objects for select to authenticated
  using (bucket_id in ('pics', 'sound') and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "femi: add" on storage.objects;
create policy "femi: add" on storage.objects for insert to authenticated
  with check (bucket_id in ('pics', 'sound') and (storage.foldername(name))[1] = (select auth.uid())::text and public.femi_room(bucket_id));
drop policy if exists "femi: remove" on storage.objects;
create policy "femi: remove" on storage.objects for delete to authenticated
  using (bucket_id in ('pics', 'sound') and (storage.foldername(name))[1] = (select auth.uid())::text);
