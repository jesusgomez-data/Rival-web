-- Migration: Función RPC para incremento atómico y seguro de visitas web
-- Fecha: 2026-09-19

create or replace function public.incrementar_visita_rival_fit()
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.proyectos
  set visitas = (coalesce(nullif(visitas::text, '')::numeric, 0) + 1)::text
  where cliente_email = 'rival.app.official@gmail.com';
$$;

-- Otorgar permisos de ejecución a usuarios anónimos (visitantes web) y autenticados
grant execute on function public.incrementar_visita_rival_fit() to anon, authenticated;
