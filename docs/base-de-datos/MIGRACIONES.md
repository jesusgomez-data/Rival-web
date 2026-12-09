# MIGRACIONES — RivalFit (Supabase)

> Última revisión y verificación en vivo: 2026-11-28 (`npm run verify:db`).

---

## Estado general

- `supabase/migrations/` contiene **únicamente migraciones oficiales con prefijo `<timestamp>_*.sql`** (31 archivos), 100% compatibles con Supabase CLI.
- Los scripts manuales históricos sin timestamp (antes en `supabase/migrations/` o sueltos dentro de `app/`) fueron verificados contra producción el `2026-11-28` (`0 tablas/columnas faltantes`) y archivados ordenadamente en `supabase/legacy-applied/`.
- Para auditar en cualquier momento el estado real de RLS, RPCs, triggers y tablas en producción, ejecutar:
  ```bash
  npm run verify:db
  ```

---

## Migraciones con timestamp (historial oficial)

Aplicadas y verificadas en orden ascendente en producción (incluyendo las tres migraciones de seguridad `20261022*`).

| Archivo | Fecha | Descripción |
|---|---|---|
| `20260304_athlete_card_columns.sql` | 2026-03-04 | Columnas de tarjeta de atleta |
| `20260304_body_stats_nutrition_checkin.sql` | 2026-03-04 | Tablas wellness (body stats, nutrición, check-in) |
| `20260629_create_event_requests.sql` | 2026-06-29 | Solicitudes de eventos atleta → centro |
| `20260630123721_add_is_colaborador.sql` | 2026-06-30 | Campo `is_colaborador` en profiles |
| `20260630125757_add_chat_features.sql` | 2026-06-30 | Mensajería interna (chat rooms + messages) |
| `20260701021600_add_post_session_notified.sql` | 2026-07-01 | Evita notificaciones duplicadas post-sesión |
| `20260702120000_class_waitlist.sql` | 2026-07-02 | Lista de espera para clases llenas |
| `20260702130000_member_emergency_expiry.sql` | 2026-07-02 | Expiración de emergencia de membresías |
| `20260702140000_hyrox_results.sql` | 2026-07-02 | Resultados HYROX |
| `20260703100000_recurring_memberships.sql` | 2026-07-03 | Membresías recurrentes |
| `20260703110000_membership_payments.sql` | 2026-07-03 | Histórico de pagos de membresías |
| `20260705100000_competitions_catalog.sql` | 2026-07-05 | Catálogo de competiciones externas |
| `20260705110000_seed_deka_athx.sql` | 2026-07-05 | Seed: competiciones DEKA y HYROX |
| `20260705120000_competition_categories.sql` | 2026-07-05 | Categorías de competición |
| `20260715120000_add_competition_registration_url.sql` | 2026-07-15 | URL de registro externo en competiciones |
| `20260717000000_add_wod_completions_partner.sql` | 2026-07-17 | Campo `partner_id` en wod_completions |
| `20260719000000_wod_completions_center_posts.sql` | 2026-07-19 | Vinculación WOD completions con posts de centro |
| `20260723_add_account_type_to_profiles.sql` | 2026-07-23 | Campo `account_type` en profiles |
| `20260723_add_trial_to_organizations.sql` | 2026-07-23 | Campos `is_trial` + `trial_ends_at` en organizations |
| `20260728000000_auth_rate_limits.sql` | 2026-07-28 | Tabla de rate limiting de auth por IP |
| `20260729000000_fix_rls_leaks.sql` | 2026-07-29 | Corrige leaks de RLS (3 fixes) |
| `20260729010000_fix_center_products_cost_leak.sql` | 2026-07-29 | Oculta coste de productos a no-staff |
| `20260729020000_fix_center_roles_leak.sql` | 2026-07-29 | Corrige leak de center_roles |
| `20260809010000_fix_center_roles_recursion.sql` | 2026-08-09 | ⚠ Corrige recursión infinita en RLS de center_roles |
| `20260816_fitness_identity_profile.sql` | 2026-08-16 | Columnas de identidad fitness en profiles |
| `20260919000000_nuevo_lead_rival_fit_trigger.sql` | 2026-09-19 | Trigger: nuevo lead → notificación |
| `20260919000001_incrementar_visitas_rpc.sql` | 2026-09-19 | RPC para incrementar contador de visitas |
| `20260919000002_create_proyectos_and_triggers.sql` | 2026-09-19 | Tabla proyectos + triggers |
| `20261022000000_protect_privileged_columns.sql` | 2026-10-22 | Protege columnas privilegiadas |
| `20261022000100_stripe_webhook_events.sql` | 2026-10-22 | Tabla idempotencia Stripe webhooks |
| `20261022000200_profiles_private_columns_and_rpcs.sql` | 2026-10-22 | Bloquea email/phone/birth_date en búsqueda pública + RPC get_my_private_profile |
| `20261209000000_add_currency_to_organizations.sql` | 2026-12-09 | ⏳ **PENDIENTE** — Columna `currency` (usd/eur) en organizations; backfill automático para centros europeos |

> ✅ Las tres migraciones `20261022*` fueron verificadas en vivo contra producción el `2026-11-28` (`npm run verify:db` → `0 fallos`).
> ⚠ La migración `20261209*` aún no se ha aplicado en producción — ver sección de acción pendiente.

---

## Scripts históricos sin timestamp (`supabase/legacy-applied/`)

Estos archivos fueron ejecutados manualmente en etapas anteriores, su presencia en el esquema de producción fue confirmada el `2026-11-28`, y se trasladaron a `supabase/legacy-applied/` (`from-migrations/` y `from-app/`) para mantener `supabase/migrations/` y `app/` limpios:

| Archivo | Qué hace |
|---|---|
| `add_class_color.sql` | Campo `color` en class_schedules |
| `add_cover_url_to_posts.sql` | Campo `cover_url` en social_posts |
| `add_members_pt_columns.sql` | Columnas PT en members |
| `add_scheduled_workouts_description.sql` | Descripción en workouts programados |
| `add_trainer_profile_columns.sql` | Columnas de perfil de entrenador |
| `add_view_tracking.sql` | Tracking de vistas |
| `add_wod_completions_leaderboard.sql` | Leaderboard en wod_completions |
| `add_wod_support_to_posts.sql` | Soporte WOD en posts |
| `create_application_plans_table.sql` | Tabla de planes de aplicación |
| `fix_wod_completions_constraints.sql` | Corrige constraints en wod_completions |
| `member_leave_requests.sql` | Solicitudes de baja de membresía |
| `professional_blocked_slots.sql` | Horarios bloqueados de profesionales |
| `professional_services_phase1.sql` | Servicios profesionales (fase 1) |
| `stripe_connect.sql` | Stripe Connect (tienda de centro) |

---

## Archivos SQL sueltos en raíz del repo (NO aplicar sin revisar)

Estos archivos **no son migraciones formales**. Son scripts ad-hoc creados durante el desarrollo. Algunos pueden estar aplicados, otros no. Revisar caso por caso antes de ejecutar.

Ejemplos: `fix_rls_organizations.sql`, `fix_gym_rls_final.sql`, `add_stripe_columns.sql`, `create_scheduled_workouts.sql`, `FIX_DATABASE.sql`, `SECURITY_HARDENING.sql`, `supabase_b2b.sql`, etc.

---

## ⚠ Acción pendiente

**Archivo**: `supabase/migrations/20261209000000_add_currency_to_organizations.sql`

Añade la columna `currency` (varchar 3, default `'usd'`) a `organizations` y hace backfill automático a `'eur'` para centros europeos según su campo `country`.

**Cómo aplicar** (Supabase Dashboard → SQL Editor):
```sql
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS currency varchar(3) NOT NULL DEFAULT 'usd';

UPDATE organizations SET currency = 'eur'
WHERE currency = 'usd'
  AND lower(country) IN (
    'spain','españa','france','francia','germany','alemania','italy','italia',
    'portugal','netherlands','holanda','países bajos','paises bajos','belgium','bélgica','belgica',
    'switzerland','suiza','austria','sweden','suecia','norway','noruega',
    'denmark','dinamarca','finland','finlandia','poland','polonia','greece','grecia',
    'ireland','irlanda','czech republic','república checa','republica checa','romania','rumanía','rumania',
    'hungary','hungría','hungria','slovakia','eslovaquia','croatia','croacia',
    'united kingdom','reino unido','uk'
  );

COMMENT ON COLUMN organizations.currency IS 'ISO 4217 currency code for payments: usd (Americas) or eur (Europe)';
```

**Verificar**:
```sql
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'organizations' AND column_name = 'currency';
-- Debe devolver: currency | character varying | 'usd'
```

---

## ✅ Migraciones de seguridad Oct-22 (ya aplicadas)

`supabase/APLICAR_EN_SUPABASE_2026-10-22.sql` → movido a `legacy-applied/APLICAR_EN_SUPABASE_2026-10-22_APPLIED.sql`.
Verificado en producción el 2026-11-28: `npm run verify:db` → 0 fallos.
