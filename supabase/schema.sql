-- Owner portal: logins, who sees what, and what each side may change.
-- For a new Supabase project. No passwords or secret keys belong here.

create table public.villas (
  id text primary key,
  version integer not null default 1,
  doc jsonb not null,
  updated_at timestamptz not null default now()
);
create table public.admins (
  user_id uuid primary key references auth.users on delete cascade
);
create table public.villa_owners (
  user_id uuid references auth.users on delete cascade,
  villa_id text references public.villas on delete cascade,
  primary key (user_id, villa_id)
);
-- Who a login belongs to, decided before the login exists. No villa means Leona admin.
create table public.access_list (
  email text not null check (email = lower(email)),
  villa_id text references public.villas on delete cascade,
  unique nulls not distinct (email, villa_id)
);

alter table public.villas enable row level security;
alter table public.admins enable row level security;
alter table public.villa_owners enable row level security;
alter table public.access_list enable row level security;
revoke all on public.villas, public.admins, public.villa_owners, public.access_list from anon, authenticated;
grant select on public.villas to authenticated;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
$$;
create function public.owns_villa(villa text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.villa_owners where user_id = (select auth.uid()) and villa_id = villa)
$$;
create function public.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when public.is_admin() then 'team'
    when exists (select 1 from public.villa_owners where user_id = (select auth.uid())) then 'owner'
  end
$$;

create policy "Admins see every villa, owners see their own" on public.villas
  for select to authenticated using ((select public.is_admin()) or public.owns_villa(id));

-- A new login gets its access from access_list, once its email is confirmed.
create function public.link_login() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is null then return new; end if;
  insert into public.admins (user_id)
    select new.id from public.access_list where email = lower(new.email) and villa_id is null
    on conflict do nothing;
  insert into public.villa_owners (user_id, villa_id)
    select new.id, villa_id from public.access_list where email = lower(new.email) and villa_id is not null
    on conflict do nothing;
  return new;
end $$;
create trigger link_login after insert or update of email_confirmed_at on auth.users
  for each row execute function public.link_login();

-- The only way to change a villa. Admins save the whole record. For an owner, only
-- new messages, answers to approvals, their own stays and read marks are taken from
-- what was sent; everything else in it is ignored.
create or replace function public.save_villa(villa text, based_on integer, new_doc jsonb)
returns table (version integer, doc jsonb)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  row public.villas;
  d jsonb;
  item jsonb;
  answer jsonb;
  stay_in date;
  stay_out date;
  today text := to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD');
  clock text := to_char(now() at time zone 'Asia/Colombo', 'YYYY-MM-DD"T"HH24:MI');
  changed integer := 0;
begin
  if not (public.is_admin() or public.owns_villa(villa)) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  select * into row from public.villas v where v.id = villa for update;
  if row.version <> based_on then
    raise exception 'stale' using errcode = 'PT409';
  end if;
  if new_doc is null or jsonb_typeof(new_doc) <> 'object' or pg_column_size(new_doc) > 2000000 then
    raise exception 'Bad data' using errcode = '22023';
  end if;

  if public.is_admin() then
    if new_doc->>'id' is distinct from villa then
      raise exception 'Bad data' using errcode = '22023';
    end if;
    -- A locked statement can be reopened (removed), never edited in place.
    if exists (select 1 from jsonb_each(coalesce(row.doc->'statements', '{}')) o
      where new_doc->'statements' ? o.key and new_doc->'statements'->o.key <> o.value) then
      raise exception 'That statement is locked. Reopen it first.' using errcode = '22023';
    end if;
    -- A new or changed stay may not land on dates somebody else took in the meantime.
    if exists (
      select 1 from jsonb_array_elements(new_doc->'stays') s
      join jsonb_array_elements(new_doc->'stays') o on o->>'id' <> s->>'id'
        and o->>'checkIn' < s->>'checkOut' and o->>'checkOut' > s->>'checkIn'
      where s->>'status' <> 'cancelled' and o->>'status' <> 'cancelled'
        and not exists (select 1 from jsonb_array_elements(row.doc->'stays') old where old = s)
    ) then
      raise exception 'Those dates were just taken. Choose other dates.' using errcode = '22023';
    end if;
    d := new_doc;
  else
    d := row.doc;

    for item in
      select m from jsonb_array_elements(new_doc->'messages') m
      where not exists (select 1 from jsonb_array_elements(d->'messages') o where o->>'id' = m->>'id')
    loop
      changed := changed + 1;
      if item->>'topic' not in ('management', 'finance', 'maintenance')
        or length(coalesce(item->>'id', '')) not between 1 and 40
        or length(trim(coalesce(item->>'text', ''))) not between 1 and 2000 then
        raise exception 'Bad message' using errcode = '22023';
      end if;
      d := jsonb_set(d, '{messages}', (d->'messages') || jsonb_build_object(
        'id', item->>'id', 'topic', item->>'topic', 'from', 'owner', 'text', trim(item->>'text'), 'at', clock));
    end loop;

    for item in select a from jsonb_array_elements(row.doc->'approvals') a where a->>'state' = 'waiting' loop
      select a into answer from jsonb_array_elements(new_doc->'approvals') a where a->>'id' = item->>'id' limit 1;
      continue when answer is null or coalesce(answer->>'state', '') not in ('approved', 'declined');
      changed := changed + 1;
      d := jsonb_set(d, '{approvals}', (
        select jsonb_agg(case when a->>'id' = item->>'id' then a || jsonb_strip_nulls(jsonb_build_object(
          'state', answer->>'state', 'answeredOn', today,
          'answerNote', nullif(left(trim(answer->>'answerNote'), 300), ''))) else a end order by n)
        from jsonb_array_elements(d->'approvals') with ordinality t(a, n)));
      if answer->>'state' = 'approved' then
        d := jsonb_set(d, '{jobs}', (d->'jobs') || jsonb_build_object(
          'id', 'job-' || (item->>'id'), 'title', item->>'title',
          'note', 'Approved up to LKR ' || to_char((item->>'cost')::numeric, 'FM999,999,999,990'),
          'date', item->>'answerBy', 'cost', 0, 'state', 'planned'));
      end if;
      d := jsonb_set(d, '{updates}', jsonb_build_array(jsonb_build_object(
        'id', gen_random_uuid()::text, 'date', today, 'area', 'Upkeep',
        'text', (item->>'title') || ': ' || (answer->>'state') || ' by the owner')) || (d->'updates'));
    end loop;

    for item in
      select s from jsonb_array_elements(new_doc->'stays') s
      where not exists (select 1 from jsonb_array_elements(d->'stays') o where o->>'id' = s->>'id')
    loop
      changed := changed + 1;
      stay_in := (item->>'checkIn')::date;
      stay_out := (item->>'checkOut')::date;
      if length(coalesce(item->>'id', '')) not between 1 and 40 or stay_in is null or stay_out is null
        or stay_out <= stay_in or stay_in < today::date
        or stay_out > date_trunc('month', today::date) + interval '13 months' then
        raise exception 'Those dates cannot be booked.' using errcode = '22023';
      end if;
      if exists (select 1 from jsonb_array_elements(d->'stays') o
        where o->>'status' <> 'cancelled' and (o->>'checkIn')::date < stay_out and (o->>'checkOut')::date > stay_in) then
        raise exception 'Those dates were just taken. Choose other dates.' using errcode = '22023';
      end if;
      d := jsonb_set(d, '{stays}', (
        select jsonb_agg(s order by s->>'checkIn') from jsonb_array_elements((d->'stays') || jsonb_build_object(
          'id', item->>'id', 'kind', 'owner', 'guest', 'Owner stay', 'guests', 0, 'channel', null,
          'checkIn', to_char(stay_in, 'YYYY-MM-DD'), 'checkOut', to_char(stay_out, 'YYYY-MM-DD'),
          'nightly', 0, 'status', 'confirmed', 'bookedOn', today, 'source', 'leona')) s));
      d := jsonb_set(d, '{updates}', jsonb_build_array(jsonb_build_object(
        'id', gen_random_uuid()::text, 'date', today, 'area', 'Bookings',
        'text', 'Owner stay added, ' || to_char(stay_in, 'FMDD Mon') || ' – ' || to_char(stay_out, 'FMDD Mon'))) || (d->'updates'));
    end loop;

    if changed > 5 then raise exception 'Too many changes at once' using errcode = '22023'; end if;

    d := jsonb_set(d, '{seen,owner}', (
      select jsonb_object_agg(t, least(
        greatest(coalesce((new_doc->'seen'->'owner'->>t)::integer, 0), 0),
        (select count(*) from jsonb_array_elements(d->'messages') m where m->>'topic' = t)))
      from unnest(array['management', 'finance', 'maintenance']) t));
  end if;

  return query update public.villas v set doc = d, version = v.version + 1, updated_at = now()
    where v.id = villa returning v.version, v.doc;
end $$;

-- Admins only: a new villa, and which emails may open it as an owner.
create or replace function public.add_villa(new_doc jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  if coalesce(new_doc->>'id', '') !~ '^villa-[a-z0-9]{1,30}$' or length(trim(coalesce(new_doc->>'villa', ''))) = 0
    or pg_column_size(new_doc) > 2000000 then
    raise exception 'Bad data' using errcode = '22023';
  end if;
  insert into public.villas (id, doc) values (new_doc->>'id', new_doc);
end $$;

create or replace function public.villa_logins(villa text) returns table (email text, ready boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  return query select a.email, exists (
      select 1 from auth.users u join public.villa_owners o on o.user_id = u.id
      where lower(u.email) = a.email and o.villa_id = a.villa_id)
    from public.access_list a where a.villa_id = villa order by a.email;
end $$;

-- Owners only: this can never make somebody an admin.
create or replace function public.set_owner(villa text, who text, allowed boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  address text := lower(trim(who));
begin
  if not public.is_admin() then raise exception 'Not allowed' using errcode = '42501'; end if;
  if villa is null or not exists (select 1 from public.villas v where v.id = villa) then
    raise exception 'That villa was not found.' using errcode = '22023';
  end if;
  if allowed then
    if coalesce(address, '') !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' or length(address) > 254 then
      raise exception 'Enter a full email address.' using errcode = '22023';
    end if;
    if exists (select 1 from public.access_list a where a.email = address and a.villa_id is null) then
      raise exception 'That email is a Leona team login. Use the owner’s own email.' using errcode = '22023';
    end if;
    insert into public.access_list (email, villa_id) values (address, villa) on conflict do nothing;
    insert into public.villa_owners (user_id, villa_id)
      select u.id, villa from auth.users u where lower(u.email) = address and u.email_confirmed_at is not null
      on conflict do nothing;
  else
    delete from public.access_list a where a.email = address and a.villa_id = villa;
    delete from public.villa_owners o using auth.users u
      where u.id = o.user_id and lower(u.email) = address and o.villa_id = villa;
  end if;
end $$;

revoke all on function public.is_admin(), public.owns_villa(text), public.my_role(), public.link_login(),
  public.save_villa(text, integer, jsonb), public.add_villa(jsonb), public.villa_logins(text),
  public.set_owner(text, text, boolean) from public, anon, authenticated;
grant execute on function public.is_admin(), public.owns_villa(text), public.my_role(),
  public.save_villa(text, integer, jsonb), public.add_villa(jsonb), public.villa_logins(text),
  public.set_owner(text, text, boolean) to authenticated;
