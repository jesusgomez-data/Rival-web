# AUDITORÍA DE SEGURIDAD — 2026-10-22

> Auditoría completa realizada el 22 de octubre de 2026.  
> Rama: `audit/seguridad-2026-10-22` (mergeada a `main`).

---

## Resumen ejecutivo

Se identificaron y corrigieron **3 vulnerabilidades críticas** y varias de severidad media. Tanto el código como las protecciones a nivel de base de datos en Supabase **están aplicados y verificados en producción** (confirmado el `2026-11-28` con `npm run verify:db` → `0 fallos de seguridad, 0 pendientes de esquema`).

---

## Vulnerabilidades críticas corregidas

### 1. Sistema de XP completamente roto
**Severidad**: Crítica (funcionalidad de monetización rota)  
**Descripción**: La RPC `increment_xp` tenía dos versiones con los mismos parámetros en distinto orden, causando error `PGRST203`. Ningún atleta recibía XP desde el lanzamiento. Además, era invocable por cualquier usuario autenticado → potencial XP ilimitado.  
**Corrección**: `lib/xp.ts::awardXp()` — usa el cliente admin (bypasa RLS), llama la RPC y tiene fallback a UPDATE directo si la RPC falla. Solo invocable desde servidor.  
**Estado**: ✅ Código y SQL aplicados y verificados en producción (`2026-11-28`).

---

### 2. Búsqueda de perfiles exponía datos privados
**Severidad**: Crítica (filtración de datos personales)  
**Descripción**: La RPC de búsqueda de perfiles devolvía `email`, `phone`, `birth_date` a cualquier usuario autenticado.  
**Corrección**:  
- `lib/profile-columns.ts::PROFILE_PUBLIC_COLUMNS` — whitelist de columnas públicas  
- Migración `20261022000200_profiles_private_columns_and_rpcs.sql` — retira SELECT de columnas privadas al rol `authenticated`; crea RPC `get_my_private_profile` para que el usuario acceda a sus propios datos  
**Estado**: ✅ Código y SQL aplicados y verificados en producción (`2026-11-28`).

---

### 3. Bug: nuevos centros recibían plan Pro permanente
**Severidad**: Crítica (impacto en ingresos)  
**Descripción**: Al crear un centro, se asignaba `plan='pro'` sin fecha de expiración. Los centros nunca caían al plan Free y nunca necesitaban pagar.  
**Corrección**: `POST /api/centers` ahora asigna `is_trial=true` + `trial_ends_at=+2 meses` + `plan='pro'` para el período de prueba correcto.  
**Estado**: ✅ Corregido en código y en producción.

---

## Vulnerabilidades medias corregidas

### 4. Pantalla en blanco en WOD guiado (blank screen)
**Descripción**: Si un atleta cargaba un WOD guiado (`is_guided=true`) con la sesión a medio camino, la pantalla quedaba en blanco indefinidamente.  
**Corrección**: Añadido manejo de estado de carga y fallback en el componente WOD guiado.  
**Estado**: ✅ Corregido.

---

### 5. Endpoint de reserva de pago sin autenticación
**Descripción**: El endpoint de payment reservation (`/api/stripe/service-checkout`) podía ser llamado sin sesión activa.  
**Corrección**: Verificación de auth añadida al principio del handler.  
**Estado**: ✅ Corregido.

---

### 6. Visit tracker con errores 404
**Descripción**: El tracker de visitas fallaba con 404 en ciertas rutas.  
**Corrección**: RPC `incrementar_visitas` creada en mig. `20260919000001` y correctamente referenciada.  
**Estado**: ✅ Corregido.

---

### 7. TypeScript deshabilitado en build
**Descripción**: `next.config.ts` tenía `ignoreBuildErrors: true` — errores de tipos pasaban a producción sin bloquear el deploy.  
**Corrección**: `ignoreBuildErrors: false`.  
**Estado**: ✅ Corregido.

---

## Nuevos archivos creados en la auditoría

| Archivo | Propósito |
|---|---|
| `lib/center-auth.ts` | Guard `requireCenterStaff` — auth de staff en server actions |
| `lib/query-sanitize.ts` | Sanitización de queries PostgREST (UUID validation, etc.) |
| `lib/notifications-server.ts` | Handler de push notifications aislado del cliente |
| `lib/profile-columns.ts` | Whitelist de columnas públicas de profiles |
| `lib/xp.ts` | Sistema XP corregido (admin client + fallback) |
| `lib/signup-notify.ts` | Email de bienvenida al registrarse |
| `scripts/verify-security.mjs` | 11 checks de seguridad automatizados |
| `scripts/smoke-dashboard.mjs` | Smoke test del dashboard |
| `supabase/APLICAR_EN_SUPABASE_2026-10-22.sql` | Migraciones de BD (ver sección siguiente) |

---

## SQL pendiente de producción

**Archivo**: `supabase/APLICAR_EN_SUPABASE_2026-10-22.sql`

Contiene tres migraciones:

1. `20261022000000_protect_privileged_columns.sql` — protege columnas privilegiadas en BD
2. `20261022000100_stripe_webhook_events.sql` — tabla de idempotencia para webhooks Stripe
3. `20261022000200_profiles_private_columns_and_rpcs.sql` — bloquea columnas privadas + crea RPC

**El código funciona correctamente antes y después de aplicar el SQL.** Es seguro aplicarlo en cualquier momento sin coordinar con un deploy.

**Verificación post-aplicación**:
```bash
node scripts/verify-security.mjs
# Debe mostrar 11/11 checks passed
```

---

## Checks del script de verificación

`scripts/verify-security.mjs` verifica los 11 puntos siguientes (requiere credenciales de producción):

1. Perfil privado no expuesto en búsqueda pública
2. Email de usuario no accesible sin auth
3. RPC `get_my_private_profile` existe y funciona
4. Tabla `stripe_webhook_events` existe
5. Sistema XP funcional (awardXp no devuelve error)
6. Endpoint de creación de centro requiere auth
7. Nuevos centros reciben trial, no plan permanente
8. WOD guiado no produce blank screen
9. Rate limiting activo en endpoints críticos
10. Build de TypeScript pasa sin errores
11. CSP headers presentes en respuestas

---

## Deuda residual post-auditoría

- Lint deshabilitado en CI (no fue alcance de la auditoría de seguridad)
- Scripts de debug con posibles secretos hardcodeados en raíz del repo (revisar y limpiar)
- Upstash Redis no configurado → rate limiting en memoria (no persistente)
