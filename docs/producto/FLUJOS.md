# FLUJOS CLAVE — RivalFit

> Última revisión: 2026-11-25.

---

## 1. Registro de atleta

```
Landing / for-centers
  └─ /signup
       ├─ Formulario (email + password)
       ├─ Cloudflare Turnstile (CAPTCHA anti-bot)
       ├─ supabase.auth.signUp()
       │    └─ trigger BD: nuevo perfil en `profiles`
       ├─ lib/signup-notify.ts → email de bienvenida vía Resend
       └─ redirect → /onboarding
            ├─ Paso 1: nombre, deporte principal, nivel
            ├─ Paso 2: foto de perfil (opcional)
            └─ redirect → /dashboard
```

**Auth alternativa**: OAuth Google (`/auth/callback`).

---

## 2. Registro de centro

```
/center-signup
  ├─ Formulario: nombre, dirección, deporte
  ├─ POST /api/centers  (rate-limited: lib/rate-limit.ts)
  │    ├─ Verifica autenticación
  │    ├─ Crea registro en `organizations`
  │    ├─ Asigna is_trial=true, trial_ends_at=+2 meses, plan='pro'
  │    └─ Crea rol 'owner' en `center_roles`
  └─ redirect → /center-owner/[centerId]
```

---

## 3. Pago de plan de centro (Stripe)

```
/center-owner → Configuración → Upgrade
  └─ POST /api/stripe/service-checkout  (requiere auth)
       ├─ Crea/recupera Stripe Customer
       ├─ Crea Checkout Session con priceId del plan
       └─ redirect → Stripe Hosted Checkout
            ├─ Pago exitoso → webhook /api/webhooks/stripe
            │    ├─ Verifica firma STRIPE_WEBHOOK_SECRET
            │    ├─ Idempotencia: tabla stripe_webhook_events (evita duplicados)
            │    ├─ checkout.session.completed
            │    │    └─ actualiza organizations.plan
            │    ├─ customer.subscription.updated/deleted
            │    │    └─ actualiza plan + estado
            │    └─ invoice.payment_failed
            │         └─ notificación al owner
            └─ Pago cancelado → redirect de vuelta
```

**Colaboradores**: flujo paralelo vía `/api/stripe/colaborador-checkout`.

---

## 4. Pago de plan atleta (Stripe)

```
/dashboard/settings → Subscription
  └─ Similar al flujo de centro
       └─ webhook actualiza profiles.subscription_tier
```

---

## 5. Stripe Connect (tienda de centro)

```
/center-owner/[centerId]/tienda → Activar cobros
  └─ GET /api/stripe/connect/refresh
       └─ Redirige a Stripe Connect onboarding
            └─ Callback /api/stripe/connect/refresh
                 └─ Guarda account_id en organizations
```

---

## 6. WOD (Workout of the Day)

```
/dashboard/training → ver WOD del día
  ├─ Carga WOD del centro o WOD general de RivalFit
  ├─ Atleta completa WOD
  │    └─ POST /api/wod/complete
  │         ├─ Guarda en wod_completions (con partner opcional)
  │         ├─ lib/xp.ts::awardXp() → suma XP al atleta (admin client)
  │         └─ Actualiza leaderboard
  └─ GET /api/wod/leaderboard → clasificación del WOD
```

**WOD guiado (center-owner)**: genera WOD con IA (Gemini/Groq) vía `/api/ai-agent/chat`.

---

## 7. AI Coach

```
/dashboard/coach
  └─ POST /api/ai-agent/chat
       ├─ Verifica auth
       ├─ Comprueba cuota diaria: lib/ai-usage.ts (tabla ai_daily_usage)
       ├─ Rate limiting: lib/rate-limit.ts (Upstash o fallback memoria)
       ├─ Llama Gemini o Groq según tipo de consulta
       └─ Respuesta en streaming
```

---

## 8. Check-in de atleta en centro

```
/dashboard/checkin (atleta escanea QR del centro)
  ├─ Verifica membresía activa del atleta en ese centro
  └─ Registra asistencia en BD

/center-owner → Check-in manual (staff)
  └─ requireCenterStaff(centerId, 'coach') — lib/center-auth.ts
       └─ Registra visita
```

---

## 9. Clases y reservas

```
/dashboard/bookings → ver clases disponibles
  ├─ POST /api/classes → crear reserva
  │    ├─ Verifica aforo (class_bookings)
  │    ├─ Si lleno → añade a class_waitlist
  │    └─ Notificación push de confirmación
  └─ Cancelar reserva → libera plaza + notifica al primero en waitlist
```

---

## 10. Push notifications (PWA)

```
Atleta activa notificaciones en /dashboard/settings
  └─ Genera suscripción VAPID en browser
       └─ Guarda en push_subscriptions (Supabase)

Servidor envía notificación:
  └─ lib/notifications-server.ts::createNotification()
       └─ web-push con VAPID keys
```

---

## 11. Cron Jobs (automáticos en Vercel)

| Hora UTC | Endpoint | Qué hace |
|---|---|---|
| 00:00 diario | `/api/cron/post-session-notifications` | Envía notificaciones post-sesión a atletas que entrenaron el día anterior |
| 08:00 diario | `/api/cron/membership-reminders` | Avisa a atletas con membresía próxima a vencer |

---

## 12. Sesión multi-cuenta

Un usuario puede alternar entre su perfil atleta y el panel de gestión de su centro sin re-autenticarse. Implementado en `utils/supabase/multi-account.ts`. El middleware (`utils/supabase/middleware.ts`) determina el contexto por la ruta (`/dashboard` vs. `/center-owner`).
