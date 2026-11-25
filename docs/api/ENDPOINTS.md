# ENDPOINTS API — RivalFit

> Última revisión: 2026-11-25.  
> Base URL en producción: `https://rivalfit.app`

---

## Convenciones

- Todos los endpoints en `/api/*` son Next.js Route Handlers (server-side).
- **Autenticación**: Supabase Auth SSR. Los endpoints protegidos devuelven `401` sin sesión.
- **Rate limiting**: `lib/rate-limit.ts` con Upstash Redis (o fallback en memoria). Headers `X-RateLimit-*` en respuestas limitadas.
- **Admin**: Algunos endpoints requieren email en `ADMIN_EMAILS`.

---

## Endpoints públicos (sin auth requerida)

| Método | Path | Descripción |
|---|---|---|
| `GET` | `/api/version` | Devuelve versión del build (usado por VersionChecker para detectar nuevos deploys) |
| `GET` | `/api/instagram/webhook` | ⚠ Deshabilitado — devuelve 404 |
| `POST` | `/api/instagram/webhook` | ⚠ Deshabilitado — devuelve 404 |
| `GET` | `/api/demo-stats` | Estadísticas públicas para landing (no expone datos reales) |

---

## Endpoints protegidos (requieren auth)

### AI Coach

| Método | Path | Descripción |
|---|---|---|
| `POST` | `/api/ai-agent/chat` | Chat con AI Coach. Verifica cuota diaria (`ai_daily_usage`) y rate limiting. Usa Gemini o Groq. |

---

### Centros

| Método | Path | Descripción |
|---|---|---|
| `POST` | `/api/centers` | Crea un nuevo centro. Rate-limited. Asigna trial 2 meses. |
| `PATCH` | `/api/centers/[centerId]` | Actualiza datos de un centro. Requiere rol owner/admin. |

---

### Clases

| Método | Path | Descripción |
|---|---|---|
| `POST` | `/api/classes` | Crea reserva de clase. Gestiona aforo y waitlist. |

---

### WOD

| Método | Path | Descripción |
|---|---|---|
| `POST` | `/api/wod/complete` | Registra completion de un WOD. Suma XP al atleta vía `lib/xp.ts::awardXp`. |
| `GET` | `/api/wod/leaderboard` | Clasificación de un WOD específico. |
| `GET` | `/api/wod/my-completion` | Completion del usuario autenticado para un WOD. |
| `POST` | `/api/wod/publish` | Publica un WOD desde el panel de centro. Requiere staff. |

---

### Miembros

| Método | Path | Descripción |
|---|---|---|
| `GET/POST` | `/api/members` | Gestión de miembros de un centro. Requiere staff. |

---

### Productos / Tienda

| Método | Path | Descripción |
|---|---|---|
| `GET/POST/PATCH` | `/api/products` | CRUD de productos de la tienda del centro. Requiere staff. |

---

### Música

| Método | Path | Descripción |
|---|---|---|
| `GET` | `/api/music` | Selector de música para entrenamientos. |

---

### Instagram

| Método | Path | Descripción |
|---|---|---|
| `POST` | `/api/instagram/sync` | Sincroniza posts desde Instagram. Requiere `SYNC_SECRET` en header. |

---

## Stripe — Checkout flows

Todos requieren auth salvo indicación contraria.

| Método | Path | Descripción |
|---|---|---|
| `POST` | `/api/stripe/service-checkout` | Crea Checkout Session para plan de centro o membresía. |
| `POST` | `/api/stripe/colaborador-checkout` | Checkout para colaboradores. |
| `GET` | `/api/stripe/connect/refresh` | Refresca onboarding de Stripe Connect (tienda de centro). |

---

## Webhooks

### Stripe Webhook — `/api/webhooks/stripe`

| Método | Acceso |
|---|---|
| `POST` | Público — verificado por firma `STRIPE_WEBHOOK_SECRET` |

**Eventos procesados**:

| Evento | Acción |
|---|---|
| `checkout.session.completed` | Actualiza plan de organization o subscription_tier del atleta |
| `customer.subscription.updated` | Actualiza plan y estado |
| `customer.subscription.deleted` | Revoca plan → downgrade a Free |
| `invoice.payment_succeeded` | Registra pago exitoso |
| `invoice.payment_failed` | Notificación al owner del centro |

**Idempotencia**: Cada evento se registra en `stripe_webhook_events` (mig. 20261022000100). Si ya existe, devuelve `{received: true, duplicate: true}` sin procesar.

> ⚠ Esta tabla requiere la migración pendiente `supabase/APLICAR_EN_SUPABASE_2026-10-22.sql`. Sin ella, Stripe podría procesar eventos duplicados en reintentos.

---

## Cron Jobs (invocados por Vercel, no públicos)

| Método | Path | Schedule UTC | Descripción |
|---|---|---|---|
| `GET` | `/api/cron/post-session-notifications` | `0 0 * * *` | Notificaciones post-sesión |
| `GET` | `/api/cron/membership-reminders` | `0 8 * * *` | Recordatorios membresías |
| `GET` | `/api/cron/publish-posts` | Configurar en vercel.json | Publicación automática de posts programados |

> `publish-posts` existe como handler pero no aparece en `vercel.json` actual. Requiere añadirlo para activarse.

---

## Cabeceras de seguridad (todas las rutas)

Configuradas en `next.config.ts`. Aplican a `/*`:

| Header | Valor |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `Permissions-Policy` | `camera=(self), microphone=(self), geolocation=(self)` |
| `Content-Security-Policy` | Whitelist de dominios (ver `next.config.ts`) |
| `X-Powered-By` | Eliminado (`poweredByHeader: false`) |
