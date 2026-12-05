# Changelog

Todos los cambios notables de RivalFit se documentan aquí.  
Formato basado en [Keep a Changelog](https://keepachangelog.com/es/1.0.0/).  
Versión semántica según [SemVer](https://semver.org/lang/es/).

---

## [Unreleased] — v1.1.0

### In Progress
- Reducción de warnings ESLint (baseline actual: 3100)
- Mejoras de rendimiento en dashboard de centros

---

## [1.0.0] — 2026-11-29 · Producción

Tag: `v1.0.0-produccion`

### Added
- **Identidad tipográfica RivalFit**: Barlow Condensed + Plus Jakarta Sans + JetBrains Mono
- **WOD TV / Box TV**: Cronómetro real (FOR TIME, AMRAP, EMOM/E2MOM), HUD, podio, ticker, pitidos y cuenta atrás 10s
- **Box TV Broadcast Arena**: Rediseño completo del display de competición para pantalla grande
- **Pagos Venezuela**: Integración Binance Pay / Pago Móvil vía facturacion@rivalfit.app
- **Facturación Stripe profesionalizada**: Onboarding de centros, suite de QA y demo B2B
- **Analytics JGStudio**: Tracker de visitas y leads integrado
- **ESLint reactivado en pipeline** (FASE 4): baseline 3100 warnings, 0 errors
- **Seguridad hardening**: Rate limiting Upstash Redis en rutas de auth, permisos staff, datos privados
- **Docs estructuradas**: `docs/ops/`, `docs/producto/`, `docs/base-de-datos/`, `docs/seguridad/`, `docs/api/`
- **Modos claro/oscuro** y mejoras de contraste en PWA
- **Monedas EUR/USD**: selección global en planes

### Fixed
- Scroll lateral automático en la landing page (overflow-x en html + body)
- Recorte del mockup de teléfonos en hero (eliminado overflow-hidden)
- Pantalla en blanco al entrar a perfil público
- Pantallas en blanco en feed y WODs
- Escaneo de WOD por IA (modelo Gemini retirado → migrado)
- Recursión infinita en policy RLS de center_roles
- Scroll en web desktop y móvil
- Llamadas solapadas a /api/version en VersionChecker

### Security
- Auditoría completa de permisos staff y datos privados (2026-10-22)
- Migración RLS center_roles aplicada en prod
- Filtrado de ruido de extensiones Chrome en Sentry

### Performance
- Singleton de notificaciones
- Paginación de mensajes
- Optimización de arranque del dashboard de centros
- Fix proyección Box TV en pantalla completa (sin sidebar)

---

## [0.x] — Pre-producción (agosto–septiembre 2026)

### Added
- Feed, Posts, Entrenamientos/WODs, Perfil/Bienestar, Panel Centros B2B
- Rediseño Hero ultra-premium con UI real de la app en mockups
- Chat de empresa desktop mejorado
- Integración WhatsApp oficial (+34 674 88 59 02)
- Responsiveness mobile en Profile/Feed/Plans
- Discipline tag único y permisos de plan de medios

### Fixed
- Badge en móvil, scroll suavizado, anclaje barra inferior
- Scroll dashboard centro, cobros

---

[Unreleased]: https://github.com/jesusgomez-data/Rival-web/compare/v1.0.0-produccion...HEAD
[1.0.0]: https://github.com/jesusgomez-data/Rival-web/releases/tag/v1.0.0-produccion
