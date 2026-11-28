# DEPLOY — RivalFit (Rival-web)

> Estado: producción. Última revisión: 2026-11-25.

---

## 1. Entorno local

### Prerequisitos

- Node.js ≥ 20
- npm (incluido con Node)
- Cuenta Supabase con proyecto configurado
- Claves de los servicios externos (ver sección 3)

### Arranque

```bash
cd Rival-web
cp .env.example .env.local   # copiar plantilla
# editar .env.local con los valores reales
npm install
npm run dev                  # http://localhost:3000
```

> Supabase local: no hay `docker-compose` en el repo. El desarrollo apunta directamente al proyecto Supabase en la nube (o a un proyecto de desarrollo separado). Para usar Supabase local hay que instalar la [CLI de Supabase](https://supabase.com/docs/guides/cli) por separado.

### Comandos disponibles

```bash
npm run dev        # servidor de desarrollo (Next.js)
npm run build      # build de producción (falla si hay errores TS)
npm run start      # sirve el build de producción en local
npm run typecheck  # verificación estricta de tipos TypeScript
npm test           # suite de tests unitarios (Vitest)
npm run lint       # linter ESLint sobre código activo
```

---

## 2. Variables de entorno

Todas las variables están documentadas en `.env.example`. Nunca commitear `.env` ni `.env.local`.

### Requeridas (producción no arranca sin ellas)

| Variable | Servicio | Notas |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase | URL del proyecto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase | Clave pública (safe para frontend) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase | ⚠ Solo servidor — nunca al cliente |
| `STRIPE_SECRET_KEY` | Stripe | `sk_live_*` en producción |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe | `pk_live_*` en producción |
| `STRIPE_WEBHOOK_SECRET` | Stripe | `whsec_*` del endpoint configurado |
| `RESEND_API_KEY` | Resend | `re_*` |
| `GEMINI_API_KEY` | Google AI | Para AI Coach |
| `GROQ_API_KEY` | Groq | Para AI Coach respuestas rápidas |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push | Par de claves VAPID |
| `VAPID_PRIVATE_KEY` | Web Push | ⚠ Solo servidor |
| `NEXT_PUBLIC_APP_URL` | App | `https://rivalfit.app` en producción |
| `ADMIN_EMAILS` | App | Emails separados por coma |

### IDs de precios Stripe (8 variables)

```
NEXT_PUBLIC_STRIPE_PRICE_STARTER
NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL
NEXT_PUBLIC_STRIPE_PRICE_PRO
NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL
NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE
NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE_ANNUAL
NEXT_PUBLIC_STRIPE_PRICE_PREMIUM
NEXT_PUBLIC_STRIPE_PRICE_ELITE
```

### Opcionales pero recomendadas

| Variable | Servicio | Efecto si falta |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | Upstash Redis | Rate-limiting cae a fallback en memoria |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis | Ídem |
| `SENTRY_AUTH_TOKEN` | Sentry | Sourcemaps no se suben; stack traces ofuscados |
| `SENTRY_ORG` | Sentry | Ídem |
| `SENTRY_PROJECT` | Sentry | Ídem |

### Instagram (solo si se usa integración)

```
INSTAGRAM_ACCESS_TOKEN
INSTAGRAM_USER_ID
INSTAGRAM_APP_SECRET
SYNC_SECRET
WEBHOOK_VERIFY_TOKEN
```

---

## 3. Despliegue en Vercel

### Flujo normal

1. Hacer merge a `main`
2. Vercel detecta el push y lanza build automáticamente
3. Build ejecuta `next build` — **falla si hay errores TypeScript**
4. Si el build pasa, Vercel despliega al instante

### Requisitos del build

- Todas las variables de entorno de producción configuradas en Vercel → Settings → Environment Variables
- Zero errores TypeScript (`ignoreBuildErrors: false` desde auditoría Oct-22)
- `npm run lint` está deshabilitado — no bloquea el deploy

### Verificar estado

```bash
# Desde local, ver si el build pasa antes de mergear:
npm run build
```

---

## 4. Cron Jobs (Vercel)

Configurados en `vercel.json`. Se ejecutan automáticamente en producción:

| Endpoint | Hora UTC | Función |
|---|---|---|
| `/api/cron/post-session-notifications` | 00:00 diario | Notificaciones post-sesión a atletas |
| `/api/cron/membership-reminders` | 08:00 diario | Recordatorios de membresías próximas a vencer |

No requieren configuración adicional — Vercel los activa con el deploy.

---

## 5. Stripe Webhooks

El webhook de Stripe debe apuntar a `https://rivalfit.app/api/stripe/stripe`.

Eventos que debe escuchar (inferidos del código):
- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

El `STRIPE_WEBHOOK_SECRET` debe coincidir con el secreto del endpoint configurado en el Stripe Dashboard de producción.

---

## 6. Supabase: migraciones pendientes

### ⚠ Crítico: aplicar antes o inmediatamente después del próximo deploy

Archivo: `supabase/APLICAR_EN_SUPABASE_2026-10-22.sql`

Contiene las protecciones RLS de la auditoría de seguridad de octubre 2026. Pasos:

1. Abrir Supabase Dashboard → SQL Editor
2. Pegar el contenido completo del archivo
3. Ejecutar
4. Verificar con: `node scripts/verify-security.mjs`

> El código de la app funciona igual antes y después de aplicar el SQL. Es seguro aplicarlo sin coordinación de deploy.

### Migraciones en `supabase/migrations/`

Estas ya están aplicadas en producción (ordenadas por timestamp). Los archivos `.sql` sueltos en la raíz del repo son scripts ad-hoc de debug/fix y **no deben ejecutarse** sin revisión — su estado de aplicación es desconocido.

---

## 7. Post-deploy checklist

Después de cualquier deploy a producción:

- [ ] Verificar que el deploy en Vercel completó sin errores
- [ ] Comprobar `/api/version` devuelve la versión correcta
- [ ] Ejecutar smoke test: `node scripts/smoke-dashboard.mjs`
- [ ] Ejecutar verificación de seguridad: `node scripts/verify-security.mjs`
- [ ] Comprobar Sentry — que no aparecen errores nuevos en los primeros 10 minutos
- [ ] Si se modificó lógica de Stripe: hacer un pago de prueba end-to-end
- [ ] Si se modificó auth/RLS: comprobar que los flujos de login funcionan

---

## 8. Upstash Redis (pendiente de configurar)

Sin Redis, el rate-limiting usa un Map en memoria que se resetea con cada instancia serverless. Para activar Redis en producción:

1. Crear cuenta en [Upstash](https://upstash.com)
2. Crear una base de datos Redis
3. Copiar `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`
4. Añadirlos en Vercel → Settings → Environment Variables
5. Redeploy

---

## 9. Cuentas de test

| Cuenta | Tipo | Notas |
|---|---|---|
| `testuser_124` | Atleta con flag admin | Para probar vistas de admin |
| `verification_gym_test_unique` | Dueño de gimnasio | Para probar flujos de centro |

> Revisar y limpiar estas cuentas antes del lanzamiento público.

---

## 10. App Android (Capacitor)

No hay CI/CD configurado. Build manual:

```bash
npx cap sync android
npx cap open android    # abre Android Studio
# desde Android Studio: Build → Generate Signed Bundle / APK
```

---

## 11. Otros repos del proyecto

| Repo | Ruta | Deploy |
|---|---|---|
| Rival-web (app principal) | `Proyecto1/Rival-web/` | Vercel automático desde `main` |
| marketing (Instagram) | `Proyecto1/marketing/` | Manual / scripts locales |
| funciones (PDFs) | `Proyecto1/funciones/` | Manual / invocación directa |
