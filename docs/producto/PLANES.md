# PLANES Y PRECIOS — RivalFit

> Fuente: `lib/pricing.ts` + `lib/plan-permissions.ts`. Última revisión: 2026-11-25.

---

## 1. Planes de Centros / Gimnasios

Moneda base: **USD**. Descuento anual: **17%** (~2 meses gratis).

| Plan | Precio mensual | Precio anual | Miembros | Clases/semana |
|---|---|---|---|---|
| **Free** | $0 | $0 | hasta 20 | hasta 5 |
| **Starter** | $29/mes | $290/año ($24/mes) | hasta 80 | ilimitadas |
| **Pro** | $59/mes | $590/año ($49/mes) | hasta 200 | ilimitadas |
| **Elite** | $99/mes | $990/año ($82/mes) | ilimitados | ilimitadas |

### Matriz de features por plan de centro

| Feature | Free | Starter | Pro | Elite |
|---|:---:|:---:|:---:|:---:|
| Check-in QR digital | ✅ | ✅ | ✅ | ✅ |
| App PWA para atletas | ✅ | ✅ | ✅ | ✅ |
| Feed de comunidad | ✅ | ✅ | ✅ | ✅ |
| Facturación online (Stripe) | ❌ | ✅ | ✅ | ✅ |
| Tienda e inventario | ❌ | ✅ | ✅ | ✅ |
| Notificaciones push | ❌ | ✅ | ✅ | ✅ |
| WOD básico con IA | ❌ | ✅ | ✅ | ✅ |
| WOD Generator Pro con IA | ❌ | ❌ | ✅ | ✅ |
| Box TV Arena | ❌ | ❌ | ✅ | ✅ |
| Churn Radar | ❌ | ❌ | ✅ | ✅ |
| Analytics y reportes avanzados | ❌ | ❌ | ✅ | ✅ |
| Multi-sede centralizado | ❌ | ❌ | ❌ | ✅ |
| Marca Blanca | ❌ | ❌ | ❌ | ✅ |
| API de integración | ❌ | ❌ | ❌ | ✅ |

### Notas de implementación

- El límite de miembros se valida en servidor vía `lib/plan-permissions.ts::checkCanAddMember`.
- El límite de clases se valida vía `checkCanAddClass`.
- El alias `enterprise` → `elite` existe para compatibilidad con datos históricos.
- El plan Free tiene badge `LANZAMIENTO` (período de adopción).

---

## 2. Planes de Atletas Individuales

| Plan | Precio mensual | Precio anual |
|---|---|---|
| **Free** | $0 | $0 |
| **Premium** | $4.99/mes | $49.99/año ($4.17/mes) |
| **Elite** | $9.99/mes | $99.99/año ($8.33/mes) |

### Features por plan de atleta

| Feature | Free | Premium | Elite |
|---|:---:|:---:|:---:|
| Feed social y explorar | ✅ | ✅ | ✅ |
| Tracking básico de entrenos | ✅ | ✅ | ✅ |
| Perfil de atleta | ✅ | ✅ | ✅ |
| Comunidad y retos | ✅ | ✅ | ✅ |
| WODs personalizados con IA | ❌ | ✅ | ✅ |
| Análisis avanzado de progreso | ❌ | ✅ | ✅ |
| Sin anuncios | ❌ | ✅ | ✅ |
| Acceso a competiciones oficiales | ❌ | ❌ | ✅ |
| Badge Elite verificado | ❌ | ❌ | ✅ |
| Acceso a todos los centros conectados | ❌ | ❌ | ✅ |
| Coaching IA avanzado | ❌ | ❌ | ✅ |

---

## 3. Trial de centros nuevos

Los centros nuevos reciben **2 meses de plan Pro gratis** al crear su cuenta.  
Columnas en `organizations`: `is_trial` (bool) + `trial_ends_at` (timestamp).  
Al expirar, el centro cae al plan Free salvo que haya activado un plan de pago.

> Corregido en auditoría Oct-22: antes se asignaba Pro permanente en lugar de trial.

---

## 4. IDs de precios Stripe (variables de entorno)

| Plan | Variable mensual | Variable anual |
|---|---|---|
| Centros — Starter | `NEXT_PUBLIC_STRIPE_PRICE_STARTER` | `NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL` |
| Centros — Pro | `NEXT_PUBLIC_STRIPE_PRICE_PRO` | `NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL` |
| Centros — Elite | `NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE` | `NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE_ANNUAL` |
| Atletas — Premium | `NEXT_PUBLIC_STRIPE_PRICE_PREMIUM` | — |
| Atletas — Elite | `NEXT_PUBLIC_STRIPE_PRICE_ELITE` | — |

Los valores reales están en Vercel → Settings → Environment Variables. Nunca en el repo.

---

## 5. MRR

Helper en `lib/pricing.ts::calculateMRR(orgs)` — calcula MRR total dado un array de organizaciones con su `plan`. Usado en el panel admin.

Valores MRR por plan: Free $0 · Starter $29 · Pro $59 · Elite $99.
