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
