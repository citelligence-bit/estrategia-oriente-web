-- Estrateg.IA Oriente · esquema de inscripciones, pagos y cortesías
-- Ejecutar en Supabase > SQL Editor. Se puede ejecutar de nuevo sin perder datos.

create table if not exists public.registrations (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,            -- EIA-XXXX-XXXX
  nombre        text not null,
  apellido      text not null,
  email         text not null,
  telefono      text not null,
  documento     text not null,
  municipio     text not null,
  organizacion  text,
  cargo         text,
  perfil        text not null,
  eje           text not null,
  consent_at    timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  email_sent_at timestamptz,
  checked_in_at timestamptz,
  checked_in_by text
);

-- Tipo de entrada y pago
alter table public.registrations add column if not exists tipo        text not null default 'general' check (tipo in ('general','vip'));
alter table public.registrations add column if not exists tarifa      text;            -- "General preventa", "General", "VIP", "Cortesía"
alter table public.registrations add column if not exists precio      integer not null default 0;   -- COP
alter table public.registrations add column if not exists pago_estado text not null default 'pendiente' check (pago_estado in ('pendiente','aprobado','cortesia','rechazado'));
alter table public.registrations add column if not exists pago_ref    text;            -- referencia enviada a Wompi
alter table public.registrations add column if not exists pago_tx     text;            -- id de transacción Wompi
alter table public.registrations add column if not exists pago_metodo text;
alter table public.registrations add column if not exists paid_at     timestamptz;
alter table public.registrations add column if not exists cortesia_code text;
alter table public.registrations add column if not exists origen      text;            -- red o campaña del enlace (utm_source / utm_campaign)

create unique index if not exists registrations_email_key on public.registrations (lower(email));
create index if not exists registrations_created_idx on public.registrations (created_at desc);
create index if not exists registrations_pago_idx on public.registrations (pago_estado, tipo);

-- Códigos de cortesía: cada código tiene un tipo y un número de usos.
create table if not exists public.courtesy_codes (
  code       text primary key,          -- en MAYÚSCULAS, ej. CCO-VIP-2027
  tipo       text not null check (tipo in ('general','vip')),
  max_uses   integer not null default 1 check (max_uses > 0),
  uses       integer not null default 0,
  note       text,                      -- para quién es (aliado, prensa, ponente...)
  created_at timestamptz not null default now()
);

-- Reclama un uso de forma atómica. Devuelve el tipo o null si no hay cupo.
create or replace function public.claim_courtesy(p_code text) returns text
language sql security definer set search_path = public as $$
  update courtesy_codes set uses = uses + 1
  where code = upper(p_code) and uses < max_uses
  returning tipo;
$$;

create or replace function public.release_courtesy(p_code text) returns void
language sql security definer set search_path = public as $$
  update courtesy_codes set uses = greatest(uses - 1, 0) where code = upper(p_code);
$$;

-- Solo el servidor (service role) lee y escribe.
alter table public.registrations enable row level security;
alter table public.courtesy_codes enable row level security;
revoke execute on function public.claim_courtesy(text) from public, anon, authenticated;
revoke execute on function public.release_courtesy(text) from public, anon, authenticated;

-- Proyectos nuevos de Supabase no dan permisos automáticos: se los damos solo al servidor.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.registrations, public.courtesy_codes to service_role;
grant execute on function public.claim_courtesy(text), public.release_courtesy(text) to service_role;

-- Ejemplo de cortesías (edita y ejecuta cuando las necesites):
-- insert into courtesy_codes (code, tipo, max_uses, note) values
--   ('PRINCIPAL-VIP', 'vip', 6, 'Patrocinador principal'),
--   ('PRINCIPAL-GEN', 'general', 10, 'Patrocinador principal'),
--   ('PRENSA-2027', 'general', 15, 'Medios');
