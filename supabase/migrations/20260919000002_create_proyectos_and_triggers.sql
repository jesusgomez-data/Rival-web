-- Migration: Crear tabla proyectos, registros iniciales, trigger de leads y RPC de visitas
-- Fecha: 2026-09-19

-- 1. Crear la tabla public.proyectos si no existe
create table if not exists public.proyectos (
    id uuid default gen_random_uuid() primary key,
    nombre text not null default 'Rival Fit',
    cliente_email text not null unique,
    visitas integer not null default 0,
    leads integer not null default 0,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS (Row Level Security)
alter table public.proyectos enable row level security;

-- Políticas de RLS
drop policy if exists "Permitir lectura pública de proyectos" on public.proyectos;
create policy "Permitir lectura pública de proyectos" on public.proyectos
    for select using (true);

drop policy if exists "Permitir gestión a administradores" on public.proyectos;
create policy "Permitir gestión a administradores" on public.proyectos
    for all using (
        (auth.jwt() ->> 'email') in ('rival.app.official@gmail.com', 'jesusgomez.s@hotmail.com')
    );

-- 2. Insertar/Asegurar el registro inicial para Rival Fit
insert into public.proyectos (nombre, cliente_email, visitas, leads)
values ('Rival Fit', 'rival.app.official@gmail.com', 0, 0)
on conflict (cliente_email) do nothing;

-- 3. Crear/Reemplazar función de Trigger para Leads automáticos
create or replace function public.trigger_nuevo_lead_rival_fit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.proyectos
  set leads = leads + 1
  where cliente_email = 'rival.app.official@gmail.com';

  return new;
exception
  when others then
    raise warning 'Error incrementando leads en trigger_nuevo_lead_rival_fit: %', sqlerrm;
    return new;
end;
$$;

-- Activar el Trigger en auth.users
drop trigger if exists on_rival_fit_user_registered on auth.users;

create trigger on_rival_fit_user_registered
  after insert on auth.users
  for each row
  execute function public.trigger_nuevo_lead_rival_fit();

-- 4. Crear/Reemplazar función RPC para recuento de Visitas Web
create or replace function public.incrementar_visita_rival_fit()
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.proyectos
  set visitas = visitas + 1
  where cliente_email = 'rival.app.official@gmail.com';
$$;

-- Permisos de ejecución para la landing/web
grant execute on function public.incrementar_visita_rival_fit() to anon, authenticated;
