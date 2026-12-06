-- =====================================================================
-- Casa: database del sito
-- Da incollare in Supabase > SQL Editor > New query, poi premere Run.
-- Si può eseguire più volte senza problemi.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- tabelle ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '' check (char_length(nome) <= 40),
  colore text not null default '#9BB06B' check (colore ~ '^#[0-9A-Fa-f]{6}$'),
  creato timestamptz not null default now()
);

create table if not exists public.houses (
  id uuid primary key default gen_random_uuid(),
  nome text not null default 'Casa' check (char_length(nome) between 1 and 60),
  foto text check (foto is null or (char_length(foto) < 400000 and foto like 'data:image/%')),
  codice text not null unique,
  creata_da uuid references public.profiles(id) on delete set null,
  creata timestamptz not null default now()
);

create table if not exists public.members (
  house_id uuid not null references public.houses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  entrato timestamptz not null default now(),
  primary key (house_id, user_id)
);
create index if not exists members_user_idx on public.members(user_id);

create table if not exists public.docs (
  house_id uuid not null references public.houses(id) on delete cascade,
  col text not null check (col ~ '^[a-z]{1,20}$'),
  id text not null check (id ~ '^[A-Za-z0-9_.~:@+-]{1,200}$'),
  doc jsonb not null default '{}'::jsonb check (pg_column_size(doc) < 262144),
  deleted boolean not null default false,
  aggiornato timestamptz not null default now(),
  primary key (house_id, col, id)
);

create or replace function public.tocca_aggiornato() returns trigger
language plpgsql as $$
begin
  new.aggiornato := now();
  return new;
end $$;
drop trigger if exists docs_aggiornato on public.docs;
create trigger docs_aggiornato before update on public.docs
  for each row execute function public.tocca_aggiornato();

-- ---------- funzioni di controllo ----------
create or replace function public.is_member(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where house_id = h and user_id = auth.uid());
$$;

create or replace function public.shares_house(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members a
    join public.members b on a.house_id = b.house_id
    where a.user_id = auth.uid() and b.user_id = u
  );
$$;

-- ---------- regole di sicurezza (ognuno vede solo le sue case) ----------
alter table public.profiles enable row level security;
alter table public.houses enable row level security;
alter table public.members enable row level security;
alter table public.docs enable row level security;

drop policy if exists "profili: leggi" on public.profiles;
create policy "profili: leggi" on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_house(id));
drop policy if exists "profili: modifica il tuo" on public.profiles;
create policy "profili: modifica il tuo" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "case: leggi le tue" on public.houses;
create policy "case: leggi le tue" on public.houses for select to authenticated
  using (public.is_member(id));
drop policy if exists "case: modifica le tue" on public.houses;
create policy "case: modifica le tue" on public.houses for update to authenticated
  using (public.is_member(id)) with check (public.is_member(id));

drop policy if exists "membri: leggi" on public.members;
create policy "membri: leggi" on public.members for select to authenticated
  using (public.is_member(house_id));

drop policy if exists "dati: leggi" on public.docs;
create policy "dati: leggi" on public.docs for select to authenticated
  using (public.is_member(house_id));
drop policy if exists "dati: aggiungi" on public.docs;
create policy "dati: aggiungi" on public.docs for insert to authenticated
  with check (public.is_member(house_id));
drop policy if exists "dati: modifica" on public.docs;
create policy "dati: modifica" on public.docs for update to authenticated
  using (public.is_member(house_id)) with check (public.is_member(house_id));
-- Nessuna regola di cancellazione: si cancella solo segnando "deleted",
-- così le notifiche in tempo reale non escono mai dalla casa.

-- ---------- permessi ----------
revoke all on table public.profiles, public.houses, public.members, public.docs from anon, authenticated;
grant usage on schema public to authenticated;
grant select on table public.profiles, public.houses, public.members, public.docs to authenticated;
grant insert, update on table public.docs to authenticated;
grant update (nome, colore) on table public.profiles to authenticated;
grant update (nome, foto) on table public.houses to authenticated;

-- ---------- codice d'invito ----------
create or replace function public.nuovo_codice() returns text
language plpgsql volatile set search_path = public, extensions as $$
declare
  alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea;
  c text;
begin
  loop
    b := gen_random_bytes(6);
    c := '';
    for i in 0..5 loop
      c := c || substr(alfabeto, 1 + (get_byte(b, i) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.houses where codice = c);
  end loop;
  return c;
end $$;

-- ---------- azioni sulle case ----------
create or replace function public.create_house(p_nome text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'non_autenticato'; end if;
  insert into public.profiles (id) values (auth.uid()) on conflict do nothing;
  insert into public.houses (nome, codice, creata_da)
    values (left(coalesce(nullif(trim(p_nome), ''), 'Casa'), 60), public.nuovo_codice(), auth.uid())
    returning id into h;
  insert into public.members (house_id, user_id) values (h, auth.uid());
  return h;
end $$;

create or replace function public.join_house(p_codice text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare h uuid;
begin
  if auth.uid() is null then raise exception 'non_autenticato'; end if;
  select id into h from public.houses where codice = upper(trim(p_codice));
  if h is null then raise exception 'codice_non_valido'; end if;
  insert into public.profiles (id) values (auth.uid()) on conflict do nothing;
  insert into public.members (house_id, user_id) values (h, auth.uid()) on conflict do nothing;
  return h;
end $$;

-- Esce dalla casa. Se era l'ultima persona, la casa viene eliminata con tutti i dati.
create or replace function public.leave_house(p_casa uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'non_autenticato'; end if;
  delete from public.members where house_id = p_casa and user_id = auth.uid();
  if not found then raise exception 'non_membro'; end if;
  if not exists (select 1 from public.members where house_id = p_casa) then
    delete from public.houses where id = p_casa;
    return 'eliminata';
  end if;
  return 'uscito';
end $$;

create or replace function public.new_code(p_casa uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare c text;
begin
  if not public.is_member(p_casa) then raise exception 'non_membro'; end if;
  c := public.nuovo_codice();
  update public.houses set codice = c where id = p_casa;
  return c;
end $$;

-- Toglie davvero gli elementi cancellati da più di 2 giorni.
create or replace function public.purge_deleted(p_casa uuid) returns void
language sql security definer set search_path = public as $$
  delete from public.docs
  where house_id = p_casa and deleted and aggiornato < now() - interval '2 days'
    and public.is_member(p_casa);
$$;

revoke execute on function public.nuovo_codice() from public, anon, authenticated;
revoke execute on function public.create_house(text), public.join_house(text), public.leave_house(uuid),
  public.new_code(uuid), public.purge_deleted(uuid) from public, anon;
grant execute on function public.create_house(text), public.join_house(text), public.leave_house(uuid),
  public.new_code(uuid), public.purge_deleted(uuid), public.is_member(uuid), public.shares_house(uuid) to authenticated;

-- ---------- sveglia: tiene attivo il database (la chiama Cloudflare ogni 2 giorni) ----------
create or replace function public.sveglia() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from public.docs limit 1;
end;
$$;
revoke execute on function public.sveglia() from public;
grant execute on function public.sveglia() to anon, authenticated;

-- ---------- profilo creato alla registrazione ----------
create or replace function public.nuovo_utente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, colore)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nome', ''), 40),
    (array['#9BB06B','#E58B6E','#7FA7C9','#C38AC0','#E2B04A','#62AFA2'])[1 + floor(random() * 6)::int]
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.nuovo_utente();

-- ---------- aggiornamenti in tempo reale (solo dati della casa) ----------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'docs'
  ) then
    alter publication supabase_realtime add table public.docs;
  end if;
end $$;
