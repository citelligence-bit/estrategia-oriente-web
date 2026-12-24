-- Estrateg.IA Oriente · red de contactos con escarapela NFC
-- Ejecutar en Supabase > SQL Editor DESPUÉS de schema.sql. Se puede ejecutar de nuevo sin perder datos.

-- Perfil que el asistente crea al aceptar participar. Sin fila aquí, nadie ve sus datos.
create table if not exists public.red_perfiles (
  registration_id  uuid primary key references public.registrations(id) on delete cascade,
  activo           boolean not null default true,          -- false = perfil en pausa
  busca            text[] not null default '{}',
  ofrece           text[] not null default '{}',
  presentacion     text,
  comparte_telefono boolean not null default false,
  consent_version  text not null,
  consent_at       timestamptz not null default now(),
  resumen_enviado_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.red_stands (
  id              uuid primary key default gen_random_uuid(),
  nombre          text not null,
  descripcion     text,
  material_titulo text,
  material_url    text,
  logo_url        text,
  created_at      timestamptz not null default now()
);

-- Cada escarapela o punto de toque guarda la dirección /m/<token>. El token no dice nada de la persona.
create table if not exists public.red_etiquetas (
  token           text primary key,
  registration_id uuid references public.registrations(id) on delete set null,
  stand_id        uuid references public.red_stands(id) on delete cascade,
  estado          text not null default 'libre' check (estado in ('libre','activa','anulada')),
  lote            text,
  asignada_at     timestamptz,
  asignada_por    text,
  created_at      timestamptz not null default now(),
  check (registration_id is null or stand_id is null)
);
-- Una sola escarapela activa por persona.
create unique index if not exists red_etiquetas_activa_key on public.red_etiquetas (registration_id) where estado = 'activa' and registration_id is not null;

create table if not exists public.red_conexiones (
  id            uuid primary key default gen_random_uuid(),
  de            uuid not null references public.registrations(id) on delete cascade,
  para          uuid not null references public.registrations(id) on delete cascade,
  estado        text not null default 'pendiente' check (estado in ('pendiente','aceptada','rechazada')),
  created_at    timestamptz not null default now(),
  respondida_at timestamptz,
  check (de <> para)
);
-- Una sola conexión por pareja, sin importar quién tocó primero.
create unique index if not exists red_conexiones_pareja_key on public.red_conexiones (least(de, para), greatest(de, para));
create index if not exists red_conexiones_para_idx on public.red_conexiones (para);

-- Interés en un stand. comparte = autorizó entregar nombre, organización, cargo y correo a ESA marca.
create table if not exists public.red_visitas (
  stand_id        uuid not null references public.red_stands(id) on delete cascade,
  registration_id uuid not null references public.registrations(id) on delete cascade,
  comparte        boolean not null default false,
  comparte_at     timestamptz,
  created_at      timestamptz not null default now(),
  primary key (stand_id, registration_id)
);

-- Cada apertura de una escarapela o punto de toque por alguien con perfil.
create table if not exists public.red_toques (
  id              bigint generated always as identity primary key,
  token           text not null references public.red_etiquetas(token) on delete cascade,
  registration_id uuid references public.registrations(id) on delete cascade,
  created_at      timestamptz not null default now()
);
create index if not exists red_toques_token_idx on public.red_toques (token, registration_id, created_at desc);

-- Intentos fallidos de entrar, para frenar a quien quiera adivinar.
create table if not exists public.red_intentos (
  code       text not null,
  created_at timestamptz not null default now()
);
create index if not exists red_intentos_idx on public.red_intentos (code, created_at desc);

-- Entrega una escarapela libre a un asistente. Si ya tenía otra, la anula (escarapela perdida o dañada).
create or replace function public.red_asignar(p_token text, p_code text, p_por text) returns text
language plpgsql security definer set search_path = public as $$
declare v_reg registrations; v_man red_etiquetas; v_previa boolean;
begin
  select * into v_reg from registrations where code = p_code for update;
  if not found then return 'sin_pase'; end if;
  if v_reg.pago_estado not in ('aprobado','cortesia') then return 'sin_pago'; end if;
  select * into v_man from red_etiquetas where token = p_token for update;
  if not found then return 'sin_etiqueta'; end if;
  if v_man.stand_id is not null then return 'es_stand'; end if;
  if v_man.estado = 'activa' and v_man.registration_id = v_reg.id then return 'ok'; end if;
  if v_man.estado <> 'libre' then return 'ocupada'; end if;
  update red_etiquetas set estado = 'anulada' where registration_id = v_reg.id and estado = 'activa';
  v_previa := found;
  update red_etiquetas set estado = 'activa', registration_id = v_reg.id, asignada_at = now(), asignada_por = p_por where token = p_token;
  return case when v_previa then 'reemplazo' else 'ok' end;
end $$;

-- Pide conexión. Si la otra persona ya la había pedido (o antes la rechazó y ahora toca), queda aceptada.
create or replace function public.red_conectar(p_de uuid, p_para uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v red_conexiones;
begin
  insert into red_conexiones (de, para) values (p_de, p_para) on conflict do nothing;
  if found then return 'pendiente'; end if;
  select * into v from red_conexiones
    where least(de, para) = least(p_de, p_para) and greatest(de, para) = greatest(p_de, p_para) for update;
  if not found then return 'error'; end if;
  if v.estado <> 'aceptada' and v.para = p_de then
    update red_conexiones set estado = 'aceptada', respondida_at = now() where id = v.id;
    return 'aceptada';
  end if;
  -- A quien fue rechazado se le muestra "pendiente": no se le informa del rechazo.
  return case when v.estado = 'aceptada' then 'aceptada' else 'pendiente' end;
end $$;

-- Solo el servidor (service role) lee y escribe.
alter table public.red_perfiles   enable row level security;
alter table public.red_stands     enable row level security;
alter table public.red_etiquetas   enable row level security;
alter table public.red_conexiones enable row level security;
alter table public.red_visitas    enable row level security;
alter table public.red_toques     enable row level security;
alter table public.red_intentos   enable row level security;
revoke execute on function public.red_asignar(text, text, text) from public, anon, authenticated;
revoke execute on function public.red_conectar(uuid, uuid) from public, anon, authenticated;
grant select, insert, update, delete on public.red_perfiles, public.red_stands, public.red_etiquetas,
  public.red_conexiones, public.red_visitas, public.red_toques, public.red_intentos to service_role;
grant execute on function public.red_asignar(text, text, text), public.red_conectar(uuid, uuid) to service_role;
