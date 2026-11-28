# ARQUITECTURA — RivalFit (Rival-web)

> Estado: producción. Última revisión: 2026-11-25.

---

## 1. Stack principal

| Capa | Tecnología | Versión |
|---|---|---|
| Framework | Next.js (App Router) | ^16.2 |
| Lenguaje | TypeScript (strict) | ^5 |
| UI | React 19 + TailwindCSS 4 | — |
| Animaciones | Framer Motion | ^12 |
| Iconos | Lucide React | ^0.562 |
| Base de datos | Supabase (PostgreSQL + RLS) | @supabase/supabase-js ^2.91 |
| Auth | Supabase Auth (magic link, OAuth Google) | — |
| Pagos | Stripe | stripe ^20 |
| Email | Resend | ^6.9 |
| Rate limiting | Upstash Redis | @upstash/ratelimit ^2 |
| Monitoreo | Sentry + Replay | @sentry/nextjs ^10 |
| Push notifications | Web Push (VAPID) | web-push ^3.6 |
| AI Coach | Google Gemini + Groq | — |
| i18n | next-intl | ^4.8 |
| App móvil | Capacitor (Android) | ^8.0 |

---

## 2. Mapa de carpetas

```
Rival-web/
├── app/
│   ├── api/
│   │   ├── ai-agent/             # AI Coach endpoints
│   │   ├── centers/              # Gestión de centros
│   │   ├── classes/              # Clases y reservas
│   │   ├── cron/
│   │   │   ├── post-session-notifications/  # 00:00 UTC diario
│   │   │   ├── membership-reminders/        # 08:00 UTC diario
│   │   │   └── trial-reminders/             # 09:00 UTC diario (14d, 5d, 1d fin de prueba)
│   │   ├── instagram/            # Webhook Instagram / Meta
│   │   ├── members/
│   │   ├── music/
│   │   ├── products/             # Tienda
│   │   ├── stripe/
│   │   │   ├── stripe/           # Webhook Stripe
│   │   │   ├── connect/          # Stripe Connect (centros)
│   │   │   ├── service-checkout/
│   │   │   └── colaborador-checkout/
│   │   ├── version/
│   │   ├── webhooks/
│   │   └── wod/
│   ├── dashboard/                # Área atleta (17+ secciones)
│   │   ├── analytics/ body-stats/ bookings/ checkin/
│   │   ├── coach/                # AI Coach
│   │   ├── competitions/ explore/ gyms/ hyrox/ leaderboard/
│   │   ├── messages/ notifications/ nutrition/
│   │   ├── post/ profile/ settings/ stories/ training/ videos/
│   │   └── wellness-actions.ts
│   ├── center-owner/             # Dashboard gestor de centros (15+ secciones)
│   │   ├── centers/
│   │   └── login/
│   ├── auth/                     # Flujos OAuth
│   ├── landing/                  # Landing pública (atletas)
│   ├── for-centers/              # Landing B2B centros
│   ├── onboarding/
│   ├── signup/ login/ forgot-password/ reset-password/
│   ├── legal/
│   └── gym/                      # Perfil público de centro
├── components/
│   ├── analytics/ explore/ landing/ onboarding/
│   ├── profile/ pwa/ training/ video/ wellness/
│   └── ActivityHeatmap WODLeaderboardModal VideoFeed etc.
├── lib/                          # Lógica de negocio / helpers de servidor
│   ├── center-auth.ts            # requireCenterStaff — guard de staff
│   ├── plan-permissions.ts       # Qué puede hacer cada plan
│   ├── pricing.ts                # Definición de planes y precios
│   ├── xp.ts                     # Sistema de XP (fix auditoría Oct-22)
│   ├── profile-columns.ts        # Columnas seguras para búsqueda pública
│   ├── query-sanitize.ts         # Sanitización de queries PostgREST
│   ├── rate-limit.ts             # Wrapper Upstash
│   ├── notifications-server.ts   # Push notifications aisladas
│   ├── signup-notify.ts          # Email de bienvenida en registro
│   ├── stripe-config.ts
│   ├── ai-usage.ts               # Cuota diaria AI Coach
│   ├── wod-types.ts
│   └── analytics/ ...
├── utils/                        # Clientes externos / utilidades puras
│   ├── supabase/
│   │   ├── client.ts             # Supabase browser client
│   │   ├── server.ts             # Supabase server client (RSC / Route Handlers)
│   │   ├── admin.ts              # service role — solo servidor
│   │   ├── middleware.ts         # Auth middleware Next.js
│   │   └── multi-account.ts     # Cambio de cuenta (centro + atleta)
│   ├── stripe/ config.ts  customer.ts
│   ├── admin.ts                  # Validación ADMIN_EMAILS
│   ├── cn.ts  date.ts  i18n.ts
│   ├── rate-limit.ts
│   ├── turnstile.ts              # Cloudflare Turnstile CAPTCHA
│   └── web-push-service.ts
├── supabase/
│   ├── migrations/               # 20+ migraciones SQL con timestamp
│   ├── functions/                # Edge Functions Deno (auto-close-duels)
│   └── APLICAR_EN_SUPABASE_2026-10-22.sql   # ⚠ migración seguridad pendiente
├── scripts/                      # Excluidos de tsc
│   ├── verify-security.mjs       # 11 checks de seguridad post-deploy
│   └── smoke-dashboard.mjs       # Smoke test dashboard
├── public/  messages/  branding/  android/
├── next.config.ts
├── vercel.json                   # Cron jobs
├── tsconfig.json                 # strict; excluye supabase/functions, scratch, scripts
├── instrumentation.ts            # Sentry server init
└── instrumentation-client.ts     # Sentry client init + Replay
```

---

## 3. Servicios externos

| Servicio | Uso | Variables de entorno |
|---|---|---|
| **Supabase** | BD, auth, storage, Realtime, RLS | `NEXT_PUBLIC_SUPABASE_URL` `NEXT_PUBLIC_SUPABASE_ANON_KEY` `SUPABASE_SERVICE_ROLE_KEY` |
| **Stripe** | Pagos membresías / tienda / servicios / planes de centro | `STRIPE_SECRET_KEY` `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` `STRIPE_WEBHOOK_SECRET` + 8 `NEXT_PUBLIC_STRIPE_PRICE_*` |
| **Resend** | Email transaccional | `RESEND_API_KEY` |
| **Google Gemini** | AI Coach (análisis WOD) | `GEMINI_API_KEY` |
| **Groq** | AI Coach (respuestas rápidas) | `GROQ_API_KEY` |
| **Upstash Redis** | Rate limiting producción | `UPSTASH_REDIS_REST_URL` `UPSTASH_REDIS_REST_TOKEN` |
| **Sentry** | Error tracking + performance + Replay | `SENTRY_AUTH_TOKEN` `SENTRY_ORG` `SENTRY_PROJECT` |
| **Cloudflare Turnstile** | CAPTCHA anti-bot en registro | Clave pública embebida en `TurnstileWidget.tsx` |
| **Web Push (VAPID)** | Notificaciones push PWA | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` `VAPID_PRIVATE_KEY` |
| **Instagram / Meta** | Webhook posts automáticos | `INSTAGRAM_ACCESS_TOKEN` `INSTAGRAM_USER_ID` `INSTAGRAM_APP_SECRET` `SYNC_SECRET` `WEBHOOK_VERIFY_TOKEN` |
| **Vercel** | Hosting + Cron Jobs | `NEXT_PUBLIC_APP_URL` |

---

## 4. Modelos de datos principales (Supabase)

Tablas inferidas de migraciones y código:

- **profiles** — usuario atleta; columnas privadas bloqueadas en búsqueda pública (email, phone, birth_date)
- **organizations** — centros deportivos; `is_trial`, `trial_ends_at`
- **center_roles** — staff de centros; guard en `lib/center-auth.ts`
- **memberships / membership_payments** — membresías y cobros recurrentes
- **wod_completions** — resultados WOD (incluye partner desde mig. 2026-07-17)
- **class_schedules / class_bookings / class_waitlist**
- **duels** — retos 1v1 (auto-cierre vía Edge Function)
- **competitions / competition_registrations / hyrox_results** — HYROX, DEKA
- **community_challenges**
- **social_posts / post_likes / stories** — feed social
- **messages / chat_rooms** — mensajería interna
- **products / product_sales** — tienda
- **body_stats / nutrition_entries / checkins** — wellness
- **ai_daily_usage** — cuota AI Coach por usuario/día
- **event_requests / gym_events**
- **push_subscriptions**

---

## 5. Autenticación y autorización

- **Auth**: Supabase Auth SSR (`@supabase/ssr`). Middleware en `utils/supabase/middleware.ts` protege todas las rutas de dashboard y center-owner.
- **Multi-cuenta**: `utils/supabase/multi-account.ts` — un usuario puede ser atleta y gestor de centro simultáneamente.
- **Guard de staff**: `lib/center-auth.ts::requireCenterStaff` — verifica `center_roles` en cada acción administrativa de centro.
- **Admin plataforma**: `utils/admin.ts` valida email contra `ADMIN_EMAILS`.
- **Planes**: `lib/plan-permissions.ts` — Free / Starter / Pro / Elite / Center Elite.

---

## 6. Internacionalización

`next-intl` con configuración en `i18n.ts`. Traducciones en `messages/`. Rutas prefijadas por locale (ej. `/es/dashboard`, `/en/dashboard`).

---

## 7. Cron Jobs (Vercel)

Definidos en `vercel.json`:

| Path | Schedule UTC | Función |
|---|---|---|
| `/api/cron/post-session-notifications` | `0 0 * * *` | Notificaciones post-sesión |
| `/api/cron/membership-reminders` | `0 8 * * *` | Recordatorios de membresías |

---

## 8. Otros repos del proyecto raíz

El directorio raíz `Proyecto1/` contiene tres repos independientes:

| Carpeta | Descripción |
|---|---|
| `Rival-web/` | Aplicación principal (este repo) |
| `marketing/` | Automatización Instagram (Python + Node; repo propio con `.git`) |
| `funciones/` | Generación PDFs / emails (`gen_pdf_email.py`) |

---

## 9. Deuda técnica conocida

| # | Problema | Impacto |
|---|---|---|
| 1 | **Lint deshabilitado en CI** — `package.json` hace `echo` en lugar de ejecutar ESLint | Errores de código pasan al build sin detectarse |
| 2 | **Scripts de debug sin limpiar** en raíz — `check_*.js`, `fix_*.sql`, `test_*.js` | Ruido; riesgo de secretos hardcodeados en disco |
| 3 | **Migraciones SQL sueltas** en raíz (20+ `.sql`) fuera de `supabase/migrations/` | Confusión sobre qué está aplicado en producción |
| 4 | **`supabase/APLICAR_EN_SUPABASE_2026-10-22.sql` pendiente** | Protecciones RLS de auditoría no aplicadas en BD |
| 5 | **Upstash Redis no configurado** — comentado en `.env.example` | Rate-limiting en producción cae a fallback en memoria |
| 6 | **Sin suite de tests automatizados** | Solo scripts manuales de smoke/QA |
| 7 | **Capacitor Android sin CI/CD** | Build Android manual |
| 8 | **Sentry sourcemaps opcionales** — solo con `SENTRY_AUTH_TOKEN` | Stack traces ofuscados en producción si no está configurado |

---

## 10. Lo que requiere confirmación en producción

- Schema Supabase real vs. migraciones locales (pueden diferir).
- Qué archivos `.sql` de la raíz están efectivamente aplicados.
- Estado de RLS antes/después de la migración de seguridad Oct-22.
- Claves VAPID activas y validez de suscripciones push existentes.
- Cuotas de Groq/Gemini alcanzadas.
- Que `STRIPE_WEBHOOK_SECRET` apunte al endpoint de producción correcto.
