-- ============================================================
-- RIVAL FIT — SQL A APLICAR (auditoría 2026-10-22)
-- Pegar ENTERO en Supabase Dashboard -> SQL Editor -> Run,
-- después de desplegar el código. Es idempotente: se puede
-- ejecutar más de una vez sin problema.
-- Luego verificar con: node scripts/verify-security.mjs
-- ============================================================

-- >>>>>>>>>> migrations/20261022000000_protect_privileged_columns.sql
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

-- >>>>>>>>>> migrations/20261022000100_stripe_webhook_events.sql
-- Idempotencia del webhook de Stripe (auditoría 2026-10-22).
-- Stripe reintenta eventos; sin esto una compra de tienda reintentada crea
-- ventas duplicadas, descuenta stock dos veces y publica posts repetidos.
CREATE TABLE IF NOT EXISTS public.stripe_webhook_events (
    id          text PRIMARY KEY,           -- event.id de Stripe (evt_...)
    type        text NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now()
);

-- Solo el service_role (webhook) escribe/lee: RLS activo y sin políticas.
ALTER TABLE public.stripe_webhook_events ENABLE ROW LEVEL SECURITY;

-- >>>>>>>>>> migrations/20261022000200_profiles_private_columns_and_rpcs.sql
-- =====================================================================
-- RIVAL FIT — Privacidad de perfiles y funciones RPC (auditoría 2026-10-22)
-- Ejecutar en: Supabase Dashboard -> SQL Editor  (DESPUÉS de desplegar el
-- código de la auditoría: el código nuevo funciona antes y después).
-- =====================================================================
-- Comprobado en producción el 2026-10-22:
--  * search_profiles_rpc era ejecutable SIN sesión y devolvía perfiles
--    completos (email, teléfono, fecha de nacimiento, stripe_customer_id).
--  * Cualquier usuario con sesión leía email (30) y teléfono (12) de todos.
--  * increment_xp tiene dos versiones con los mismos parámetros en distinto
--    orden: PostgREST no sabe cuál usar y la llamada falla siempre.
--  * increment_likes / decrement_likes / increment_ad_clicks y otras eran
--    ejecutables por anónimos (manipulación de contadores).
--  * conversation_participants y trial_requests eran legibles por cualquier
--    usuario con sesión (quién habla con quién, quién pide pruebas dónde).
-- =====================================================================

-- ---------- 1. Columnas privadas de profiles ----------
-- El rol authenticated deja de poder leer email, phone, birth_date y
-- stripe_customer_id de nadie. Si añades una columna pública nueva a
-- profiles, añádela a este GRANT y a lib/profile-columns.ts.
REVOKE SELECT ON public.profiles FROM authenticated;
GRANT SELECT (
  id, username, full_name, avatar_url, bio, main_sport, level, gym_home,
  xp_points, created_at, updated_at, privacy_setting, cover_url, cover_position,
  subscription_tier, status, featured_rms, is_official, birth_date_public,
  power_stat, endurance_stat, agility_stat, consistency_stat, gender,
  location, website, is_admin, is_colaborador, account_type,
  sports_modalities, athlete_level, primary_discipline
) ON public.profiles TO authenticated;

-- El propio usuario obtiene sus datos privados con esta función.
CREATE OR REPLACE FUNCTION public.get_my_private_profile()
RETURNS json
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object('email', email, 'phone', phone, 'birth_date', birth_date)
  FROM public.profiles
  WHERE id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_private_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_private_profile() TO authenticated;

-- ---------- 2. increment_xp: una sola versión, solo servidor ----------
DROP FUNCTION IF EXISTS public.increment_xp(uuid, integer);
DROP FUNCTION IF EXISTS public.increment_xp(integer, uuid);
CREATE FUNCTION public.increment_xp(amount integer, profile_id uuid)
RETURNS void
LANGUAGE sql SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.profiles
  SET xp_points = coalesce(xp_points, 0) + amount
  WHERE id = profile_id;
$$;
REVOKE ALL ON FUNCTION public.increment_xp(integer, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_xp(integer, uuid) TO service_role;

-- ---------- 3. Funciones que solo debe usar el servidor ----------
DO $$
DECLARE fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'search_profiles_rpc', 'increment_likes', 'decrement_likes',
        'get_finished_unnotified_bookings', 'incrementar_leads',
        'incrementar_visitas', 'incrementar_visita_rival_fit',
        'incrementar_lead_rival_fit', 'rls_auto_enable'
      )
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon, authenticated', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn);
  END LOOP;
END $$;

-- Contadores de anuncios: solo usuarios con sesión (los llama el feed).
DO $$
DECLARE fn regprocedure;
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('increment_ad_clicks', 'increment_ad_views',
                        'get_conversation_between_users', 'get_mutual_follows',
                        'get_user_rank_in_wod')
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', fn);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn);
  END LOOP;
END $$;

-- ---------- 4. conversation_participants: solo mis conversaciones ----------
CREATE OR REPLACE FUNCTION public.rf_is_conversation_member(conv uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = conv AND user_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.rf_is_conversation_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rf_is_conversation_member(uuid) TO authenticated;

-- RESTRICTIVE: se suma (AND) a las políticas que ya existan.
DROP POLICY IF EXISTS rf_participants_only_members ON public.conversation_participants;
CREATE POLICY rf_participants_only_members ON public.conversation_participants
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (public.rf_is_conversation_member(conversation_id));

-- ---------- 5. trial_requests: el solicitante o el staff del centro ----------
CREATE OR REPLACE FUNCTION public.rf_is_org_staff(org uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.organizations o
    WHERE o.id = org AND (o.owner_id = auth.uid() OR o.head_coach_id = auth.uid())
  ) OR EXISTS (
    SELECT 1 FROM public.center_roles r
    WHERE r.organization_id = org AND r.user_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.rf_is_org_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rf_is_org_staff(uuid) TO authenticated;

DROP POLICY IF EXISTS rf_trial_requests_owner_or_staff ON public.trial_requests;
CREATE POLICY rf_trial_requests_owner_or_staff ON public.trial_requests
  AS RESTRICTIVE FOR SELECT TO anon, authenticated
  USING (user_id = auth.uid() OR public.rf_is_org_staff(organization_id));

NOTIFY pgrst, 'reload schema';

-- =====================================================================
-- VERIFICACIÓN (desde la carpeta Rival-web):
--   node scripts/verify-security.mjs
-- =====================================================================
