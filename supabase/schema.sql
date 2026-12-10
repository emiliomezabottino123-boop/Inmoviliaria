-- =====================================================================
-- Puertas Abiertas Bienes Raíces — Esquema de base de datos (Supabase)
-- Se puede volver a ejecutar sin romper nada (idempotente).
-- =====================================================================

-- ---------- Administradores del panel ----------
-- rol 'gestor'  = desarrollador (Plan 1: carga las propiedades)
-- rol 'cliente' = la inmobiliaria (Plan 2: carga sus propias propiedades)
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  nombre     text,
  rol        text not null default 'cliente' check (rol in ('gestor', 'cliente')),
  created_at timestamptz not null default now()
);

-- ¿El usuario que hace la consulta es administrador?
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- Propiedades ----------
create table if not exists public.propiedades (
  id              text primary key,
  titulo          text not null,
  operacion       text not null check (operacion in ('venta', 'alquiler')),
  tipo            text not null check (tipo in ('casa', 'terreno', 'departamento')),
  ciudad          text not null,
  zona            text,
  precio          numeric,
  moneda          text not null default 'Gs' check (moneda in ('Gs', 'USD')),
  superficie      numeric not null default 0,
  construida      numeric not null default 0,
  habitaciones    integer not null default 0,
  banos           integer not null default 0,
  descripcion     text,
  caracteristicas text[] not null default '{}',
  fotos           text[] not null default '{}',
  destacada       boolean not null default false,
  publicada       boolean not null default true,
  estado          text not null default 'disponible'
                    check (estado in ('disponible', 'reservada', 'vendida', 'alquilada')),
  ejemplo         boolean not null default false,
  creado_por      uuid references auth.users (id) on delete set null default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create or replace function public.tocar_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists propiedades_updated_at on public.propiedades;
create trigger propiedades_updated_at
  before update on public.propiedades
  for each row execute function public.tocar_updated_at();

-- ---------- Ajustes generales (clave / valor) ----------
create table if not exists public.ajustes (
  clave text primary key,
  valor jsonb not null
);
insert into public.ajustes (clave, valor) values ('cotizacion_usd', '7500')
  on conflict (clave) do nothing;

-- ---------- Seguridad (Row Level Security) ----------
alter table public.admins      enable row level security;
alter table public.propiedades enable row level security;
alter table public.ajustes     enable row level security;

-- Propiedades: el público ve solo las publicadas; los admins ven y editan todo.
drop policy if exists "publico lee publicadas" on public.propiedades;
create policy "publico lee publicadas" on public.propiedades
  for select to anon, authenticated using (publicada or public.es_admin());

drop policy if exists "admins escriben" on public.propiedades;
create policy "admins escriben" on public.propiedades
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Ajustes: lectura pública, escritura de admins.
drop policy if exists "publico lee ajustes" on public.ajustes;
create policy "publico lee ajustes" on public.ajustes
  for select to anon, authenticated using (true);

drop policy if exists "admins editan ajustes" on public.ajustes;
create policy "admins editan ajustes" on public.ajustes
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Admins: cada uno puede ver su propio registro (para saber su rol). Altas solo por SQL.
drop policy if exists "admin se ve a si mismo" on public.admins;
create policy "admin se ve a si mismo" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- ---------- Fotos (Supabase Storage) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins suben fotos" on storage.objects;
create policy "admins suben fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.es_admin());

drop policy if exists "admins actualizan fotos" on storage.objects;
create policy "admins actualizan fotos" on storage.objects
  for update to authenticated using (bucket_id = 'fotos' and public.es_admin());

drop policy if exists "admins borran fotos" on storage.objects;
create policy "admins borran fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.es_admin());
