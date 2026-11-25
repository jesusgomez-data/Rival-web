# SCHEMA — Base de datos RivalFit (Supabase / PostgreSQL)

> Inferido de migraciones y código fuente. Última revisión: 2026-11-25.  
> Para el schema definitivo, consultar Supabase Dashboard → Table Editor.

---

## Convenciones

- Todas las tablas tienen RLS habilitado.
- `id` es UUID generado por Supabase salvo indicación contraria.
- `created_at` / `updated_at` presentes en la mayoría de tablas (omitidos para brevedad).
- El cliente admin (`utils/supabase/admin.ts`, service role) bypasa RLS — solo se usa en servidor.

---

## Tablas

### `profiles`
Perfil público del atleta. Extiende `auth.users`.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | FK → auth.users |
| `username` | text | Único |
| `full_name` | text | |
| `avatar_url` | text | |
| `bio` | text | |
| `main_sport` | text | |
| `level` | text | |
| `gym_home` | text | |
| `xp_points` | int | Sumado vía `lib/xp.ts::awardXp` (admin client) |
| `subscription_tier` | text | `free` \| `premium` \| `elite` |
| `is_admin` | bool | Admin de plataforma |
| `is_oficial` | bool | Cuenta oficial RivalFit |
| `is_colaborador` | bool | |
| `account_type` | text | `athlete` \| `professional` \| `center` |
| `privacy_setting` | text | |
| `primary_discipline` | text | |
| **Privadas** (RLS desde mig. 20261022) | | |
| `email` | text | Solo owner — no visible en búsqueda pública |
| `phone` | text | Solo owner |
| `birth_date` | date | Solo owner |
| `stripe_customer_id` | text | Solo owner |

**Columnas públicas listadas en**: `lib/profile-columns.ts::PROFILE_PUBLIC_COLUMNS`.

---

### `organizations`
Centro deportivo / gimnasio.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `name` | text | |
| `owner_id` | uuid | FK → profiles |
| `head_coach_id` | uuid | FK → profiles (nullable) |
| `plan` | text | `free` \| `starter` \| `pro` \| `elite` |
| `is_trial` | bool | Período de prueba activo |
| `trial_ends_at` | timestamp | +2 meses desde creación |
| `stripe_customer_id` | text | |
| `stripe_account_id` | text | Stripe Connect |
| `member_count` | int | Cache actualizado por trigger |

---

### `center_roles`
Staff de un centro. Permite múltiples roles por centro.

| Columna | Tipo | Notas |
|---|---|---|
| `organization_id` | uuid | FK → organizations |
| `user_id` | uuid | FK → profiles |
| `role` | text | `owner` \| `admin` \| `head_coach` \| `coach` |

RLS reparada en mig. `20260809010000_fix_center_roles_recursion.sql` (evita recursión infinita).

---

### `centers`
Sede física de una organización (multi-sede para plan Elite).

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `organization_id` | uuid | FK → organizations |
| `name` | text | |
| `address` | text | |

---

### `memberships`
Membresía de un atleta en un centro.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `user_id` | uuid | FK → profiles |
| `organization_id` | uuid | FK → organizations |
| `plan_name` | text | Nombre del plan del centro |
| `status` | text | `active` \| `expired` \| `cancelled` |
| `start_date` | date | |
| `end_date` | date | |
| `is_recurring` | bool | Cobro recurrente |

---

### `membership_payments`
Histórico de cobros de membresías.

| Columna | Tipo | Notas |
|---|---|---|
| `membership_id` | uuid | FK → memberships |
| `amount` | numeric | |
| `stripe_payment_intent_id` | text | |
| `status` | text | |

---

### `wod_completions`
Resultado de un atleta en un WOD.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid | |
| `user_id` | uuid | FK → profiles |
| `wod_post_id` | uuid | |
| `organization_id` | uuid | nullable |
| `score` | text | Tiempo, rondas, etc. |
| `rx` | bool | Completado como prescrito |
| `partner_id` | uuid | FK → profiles (desde mig. 20260717) |
| `center_post_id` | uuid | (desde mig. 20260719) |

---

### `class_schedules`
Horario de clases de un centro.

| Columna | Tipo | Notas |
|---|---|---|
| `organization_id` | uuid | |
| `title` | text | |
| `start_time` | timestamp | |
| `end_time` | timestamp | |
| `max_capacity` | int | |
| `color` | text | (desde mig. add_class_color.sql) |

---

### `class_bookings`
Reserva de un atleta en una clase.

| Columna | Tipo | Notas |
|---|---|---|
| `class_id` | uuid | FK → class_schedules |
| `user_id` | uuid | |
| `status` | text | `confirmed` \| `cancelled` |

---

### `class_waitlist`
Lista de espera cuando la clase está llena (desde mig. 20260702).

| Columna | Tipo | Notas |
|---|---|---|
| `class_id` | uuid | |
| `user_id` | uuid | |
| `position` | int | |

---

### `duels`
Reto 1v1 entre atletas.

| Columna | Tipo | Notas |
|---|---|---|
| `challenger_id` | uuid | |
| `opponent_id` | uuid | |
| `status` | text | `pending` \| `active` \| `completed` \| `expired` |
| `expires_at` | timestamp | Auto-cierre vía Edge Function `auto-close-duels` |

---

### `competitions`
Catálogo de competiciones externas (HYROX, DEKA, etc.).

Creada en mig. `20260705100000_competitions_catalog.sql`. Seed de datos DEKA/HYROX en `20260705110000_seed_deka_athx.sql`.

---

### `hyrox_results`
Resultados de competición HYROX de un atleta (desde mig. 20260702140000).

---

### `community_challenges`
Retos de comunidad (con participantes y ranking).

---

### `social_posts`
Publicaciones del feed social.

| Columna | Tipo | Notas |
|---|---|---|
| `user_id` | uuid | |
| `content` | text | |
| `cover_url` | text | (desde add_cover_url_to_posts.sql) |
| `is_wod_post` | bool | (desde add_wod_support_to_posts.sql) |
| `post_session_notified` | bool | Evita notificaciones duplicadas (mig. 20260701) |

---

### `messages` / `chat_rooms`
Mensajería interna (desde mig. 20260630125757_add_chat_features.sql).

---

### `products`
Tienda del centro.

---

### `body_stats` / `nutrition_entries` / `checkins`
Wellness del atleta (desde mig. 20260304_body_stats_nutrition_checkin.sql).

---

### `ai_daily_usage`
Cuota diaria de AI Coach por usuario.

---

### `event_requests`
Solicitudes de eventos de atletas a centros (desde mig. 20260629).

---

### `push_subscriptions`
Suscripciones push VAPID de atletas.

---

### `stripe_webhook_events`
Tabla de idempotencia para webhooks Stripe (desde mig. 20261022000100). Evita procesar el mismo evento dos veces.

---

### `auth_rate_limits`
Límites de intentos de auth por IP (desde mig. 20260728000000).

---

### `member_leave_requests`
Solicitudes de baja de membresía (desde member_leave_requests.sql).

---

## RLS: estado de seguridad

| Área | Estado |
|---|---|
| `profiles` columnas privadas | Protegidas desde mig. `20261022000200` — email, phone, birth_date, stripe_customer_id solo accesibles por el propio usuario vía RPC `get_my_private_profile` |
| `center_roles` recursión | Corregida en mig. `20260809010000_fix_center_roles_recursion.sql` |
| Leaks de datos de centro | Corregidos en migs. `20260729*` (3 migraciones) |
| Protecciones adicionales | **Pendientes**: `supabase/APLICAR_EN_SUPABASE_2026-10-22.sql` |
