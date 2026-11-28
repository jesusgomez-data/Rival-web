# 🏋️ RIVAL FIT — Red Social Fitness & SaaS B2B para Centros

**Estado**: Producción Ready (Pre-Comercialización / Beta Piloto)  
**Última revisión**: 2026-11-28

---

## 🎯 Visión General

**Rival Fit** une dos mundos en una sola plataforma:
- **B2C (Atletas)**: Red social deportiva, tracking de PRs, WODs con IA, competiciones (HYROX, DEKA), duelos, estadísticas corporales y nutrición.
- **B2B (Centros, Boxes y Profesionales)**: Panel unificado (`/dashboard/gyms/[id]`), agenda de clases con lista de espera, Check-in QR, **Box TV Arena** en vivo, programador WOD con IA, **Churn Radar**, tienda y cobros recurrentes con Stripe & Stripe Connect.

---

## 🚀 Arranque Rápido y Verificación

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env.local

# Servidor de desarrollo
npm run dev

# Verificación de calidad antes de desplegar
npm test           # Suite de pruebas unitarias (Vitest)
npm run typecheck  # Verificación estricta de TypeScript
npm run verify:db  # Auditoría de solo lectura contra Supabase (RLS, RPCs, esquema)
```

Rutas principales:
- **Landing Atletas**: `http://localhost:3000`
- **Landing Centros B2B (con Demo en Vivo)**: `http://localhost:3000/for-centers`
- **Alta Centro (2 meses Pro gratis)**: `http://localhost:3000/center-signup`

---

## 📚 Documentación Oficial (`docs/`)

| Documento | Propósito |
|---|---|
| [docs/ops/ARQUITECTURA.md](./docs/ops/ARQUITECTURA.md) | Stack técnico, mapa completo del repositorio y servicios externos |
| [docs/ops/DEPLOY.md](./docs/ops/DEPLOY.md) | Variables de entorno, comandos de verificación y despliegue en Vercel |
| [docs/producto/FLUJOS.md](./docs/producto/FLUJOS.md) | Flujos de usuario (Atleta, Centro Unificado, Onboarding, Stripe, WODs) |
| [docs/producto/PLANES.md](./docs/producto/PLANES.md) | Matriz oficial de planes y precios (USD) para Centros y Atletas |
| [docs/producto/PLAYBOOK-LANZAMIENTO-PILOTO.md](./docs/producto/PLAYBOOK-LANZAMIENTO-PILOTO.md) | Protocolo pre-vuelo, QA manual y estrategia de Centros Piloto |
| [docs/base-de-datos/SCHEMA.md](./docs/base-de-datos/SCHEMA.md) | Esquema de tablas PostgreSQL y políticas RLS |
| [docs/base-de-datos/MIGRACIONES.md](./docs/base-de-datos/MIGRACIONES.md) | Historial oficial de migraciones en `supabase/migrations/` |
| [docs/seguridad/AUDITORIA-2026-10-22.md](./docs/seguridad/AUDITORIA-2026-10-22.md) | Registro de auditoría de seguridad y verificaciones en producción |

---

## 🛠️ Stack Principal

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript 5, Tailwind CSS 4, Framer Motion 12
- **Backend & Auth**: Supabase (PostgreSQL + RLS + Triggers de seguridad)
- **Pagos**: Stripe Subscriptions + Stripe Connect Express
- **IA**: Google Gemini + Groq
- **Comunicaciones**: Resend (Email transaccional) + Web Push (VAPID)
- **Calidad & Observabilidad**: Vitest, Sentry, Upstash Redis Rate Limiting
- **Móvil**: PWA + Capacitor 8 (Android)
