-- Migration: Trigger automatico para conteo de nuevos leads en proyectos
-- Fecha: 2026-09-19

-- 1. Crear o reemplazar la función del trigger
create or replace function public.trigger_nuevo_lead_rival_fit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Incrementar el contador de leads sin fallar por nulos ni tipos de datos
  update public.proyectos
  set leads = (coalesce(nullif(leads::text, '')::numeric, 0) + 1)
  where cliente_email = 'rival.app.official@gmail.com';

  return new;
exception
  when others then
    -- Garantizar que el registro de usuario en auth.users NUNCA sea bloqueado por un fallo secundario
    raise warning 'Error al incrementar contador de leads en trigger_nuevo_lead_rival_fit: %', sqlerrm;
    return new;
end;
$$;

-- 2. Eliminar el trigger previo si existía para garantizar idempotencia
drop trigger if exists on_rival_fit_user_registered on auth.users;

-- 3. Activar el trigger en la tabla de usuarios de Supabase (auth.users)
create trigger on_rival_fit_user_registered
  after insert on auth.users
  for each row
  execute function public.trigger_nuevo_lead_rival_fit();
