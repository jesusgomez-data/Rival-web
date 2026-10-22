-- =====================================================================
-- RIVAL FIT — Proteger columnas privilegiadas (auditoría 2026-10-22)
-- Ejecutar en: Supabase Dashboard -> SQL Editor  (NO aplicado todavía)
-- =====================================================================
-- PROBLEMA:
--   La anon key viaja en el bundle. Cualquier usuario con sesión puede
--   hacer PATCH directo a PostgREST sobre su propia fila y ponerse
--   is_official = true / is_admin = true (admin de retos y competiciones), is_colaborador,
--   subscription_tier = 'pro', o en su centro plan = 'pro' /
--   subscription_status = 'active' sin pagar. Además dos flujos de alta de
--   centro (center-owner/centers/new y center-signup/actions) insertan
--   organizaciones con plan de pago y SIN trial_ends_at, así que el bloqueo
--   de prueba vencida nunca se activa.
--
-- SOLUCIÓN:
--   Triggers BEFORE INSERT/UPDATE que, cuando la petición viene de un
--   usuario (rol authenticated/anon), ignoran los cambios en esas columnas.
--   El service_role (webhook de Stripe, server actions con admin client) y
--   el SQL Editor (sin JWT) no se ven afectados.
-- =====================================================================

CREATE OR REPLACE FUNCTION public.is_end_user_request()
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT coalesce(auth.role(), '') IN ('authenticated', 'anon');
$$;

-- ---------- PROFILES ----------
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT public.is_end_user_request() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_official        := false;
    NEW.is_admin           := false;
    NEW.is_colaborador     := false;
    NEW.subscription_tier  := 'free';
    NEW.stripe_customer_id := NULL;
  ELSE
    NEW.is_official        := OLD.is_official;
    NEW.is_admin           := OLD.is_admin;
    NEW.is_colaborador     := OLD.is_colaborador;
    NEW.subscription_tier  := OLD.subscription_tier;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- ---------- ORGANIZATIONS ----------
CREATE OR REPLACE FUNCTION public.protect_org_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NOT public.is_end_user_request() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Todo centro nuevo creado por un usuario empieza en prueba de 2 meses.
    NEW.subscription_status        := 'trial';
    NEW.trial_ends_at              := now() + interval '2 months';
    NEW.verified                   := false;
    NEW.stripe_account_id          := NULL;
    NEW.stripe_onboarding_complete := false;
  ELSE
    NEW.plan                       := OLD.plan;
    NEW.subscription_status        := OLD.subscription_status;
    NEW.trial_ends_at              := OLD.trial_ends_at;
    NEW.verified                   := OLD.verified;
    NEW.stripe_account_id          := OLD.stripe_account_id;
    NEW.stripe_onboarding_complete := OLD.stripe_onboarding_complete;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_org_privileged ON public.organizations;
CREATE TRIGGER trg_protect_org_privileged
  BEFORE INSERT OR UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.protect_org_privileged_columns();

-- ---------- Centros ya creados sin fecha de fin de prueba ----------
-- Revisa antes cuántos hay:
--   SELECT id, name, plan, subscription_status, created_at
--   FROM public.organizations
--   WHERE subscription_status IS DISTINCT FROM 'active' AND trial_ends_at IS NULL;
-- y si procede, dales 2 meses desde su alta (o desde hoy):
--   UPDATE public.organizations
--   SET subscription_status = 'trial',
--       trial_ends_at = greatest(created_at + interval '2 months', now() + interval '14 days')
--   WHERE subscription_status IS DISTINCT FROM 'active' AND trial_ends_at IS NULL;
