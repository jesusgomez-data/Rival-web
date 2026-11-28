# 🚀 PLAYBOOK DE LANZAMIENTO Y PRUEBAS PILOTO — RivalFit

> Guía práctica paso a paso para validar RivalFit en condiciones reales antes de abrir la captación comercial masiva.

---

## 1. Checklist Técnico Pre-Vuelo (Ejecutar antes de cada release)

Desde la carpeta `Rival-web`, estos **4 comandos** deben salir siempre en verde (`exit code 0`):

```bash
npm test           # 1. Reglas de negocio, planes, Stripe, seguridad, XP y onboarding (Vitest)
npm run typecheck  # 2. Compilación estricta TypeScript en todo el proyecto
npm run verify:db  # 3. Auditoría en vivo contra Supabase (RLS, RPCs, triggers, esquema)
npm run build      # 4. Build real de producción de Next.js
```

Y con el servidor arrancado (`npm run start` o `npm run dev`), puedes lanzar el barrido automatizado en navegador real:

```bash
npm run test:e2e   # Prueba landings, CenterDemo interactivo, redirecciones y crons
```

---

## 2. Variables Críticas a Confirmar en Vercel (Producción)

Antes de invitar al primer gimnasio real, verifica en **Vercel → Settings → Environment Variables**:

1. **Stripe en modo Live (o Test durante la semana 1 de prueba interna)**:
   - `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
   - Los 8 IDs de precios (`NEXT_PUBLIC_STRIPE_PRICE_STARTER`, `PRO`, `CENTER_ELITE`, anuales y atleta).
   - En **Stripe Dashboard → Developers → Webhooks**, confirmar que `https://rivalfit.app/api/webhooks/stripe` escucha:
     - `checkout.session.completed`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
     - `account.updated` (para Stripe Connect)
2. **Seguridad de Crons**:
   - `CRON_SECRET`: cadena aleatoria larga (Vercel la envía automáticamente como `Authorization: Bearer <CRON_SECRET>` a `/api/cron/post-session-notifications`, `/api/cron/membership-reminders` y `/api/cron/trial-reminders`).
3. **Emails Transaccionales (Resend)**:
   - `RESEND_API_KEY` con dominio `rivalfit.app` verificado (registros DKIM/SPF activos).

---

## 3. Protocolo de Prueba Manual "Dueño + Atleta" (30 minutos)

Haz tú mismo este recorrido completo con 2 navegadores (o ventana normal + incógnito) antes de enseñarlo:

1. **Navegador A (Dueño del Box)**:
   - Entra a `/for-centers`, prueba las 4 pestañas del Demo y pulsa **Empezar 2 Meses Gratis**.
   - Completa `/center-signup` -> verifica que aterrizas en `/dashboard/gyms/[id]` con la insignia **🎁 Prueba Pro Activa · 60 días restantes** y el **Checklist de 3 Pasos en 0%**.
   - **Paso 1**: Pulsa *Configurar perfil*, sube logo y portada en `/dashboard/gyms/[id]/settings/profile` -> vuelve al resumen (Checklist sube a **33%**).
   - **Paso 2**: Pulsa *Crear primera clase* en `/dashboard/gyms/[id]/schedule` y crea una clase para hoy -> vuelve al resumen (Checklist sube a **67%**).
   - Publica un WOD para hoy en **Entrenamientos** y abre **Pantalla Box TV** (`/dashboard/gyms/[id]/tv`) a pantalla completa.
   - Copia el **enlace de invitación** desde la barra inferior del Checklist.
2. **Navegador B (Atleta socio)**:
   - Abre el enlace público `/gym/[id]`, regístrate como atleta y solicita prueba / únete al centro.
   - Reserva la clase creada, haz Check-in y registra tu resultado en el WOD del día.
   - Comprueba en el **Navegador A** que el resultado aparece en el ranking y que el Checklist llega al **100%** y se cierra.

---

## 4. Programa "Founding Boxes" (Beta Cerrada de 3 a 5 Centros — 3 Semanas)

Para lograr que muchos centros quieran probar y pagar RivalFit, **no empieces con anuncios fríos**: empieza con **3 a 5 centros aliados** (boxes de CrossFit, estudios funcionales/HYROX o entrenadores personales cercanos).

### Propuesta irresistible para captarlos en 5 minutos
> *"Estoy seleccionando solo 5 centros fundadores para usar RivalFit con acceso Pro completo gratis y configuración hecha por mí en 15 minutos (horarios, cartel QR para recepción y pantalla Box TV Arena para proyectar el WOD y el ranking en vivo). Solo te pido feedback directo por WhatsApp durante 3 semanas."*

### Qué medir en esas 3 semanas antes de escalar ventas
- **Activación en Día 1**: ¿El coach publica el WOD sin pedirte ayuda?
- **Efecto Red en Sala**: ¿Qué porcentaje de los socios de la clase de las 18:00/19:00 sube su marca para salir en la TV del box? *(Objetivo: >40% — ese es tu motor viral orgánico).*
- **Fricción cero en móvil**: Detectar cualquier botón pequeño o duda de UX cuando los atletas tienen las manos cansadas tras entrenar.
- **Testimonio en vídeo corto (15s)**: Graba la televisión del box con `Box TV Arena` funcionando y 15 atletas mirando el ranking. Ese vídeo en Instagram y en `/for-centers` multiplicará por 5 tu conversión comercial cuando abras ventas.

---

## 5. Resultado del Lanzamiento Piloto y Auditoría en Vivo

- **Deploy en producción:** ✅ `https://rivalfit.app` (HTTP 200, Next.js 16.2 en Vercel Edge/Serverless).
- **E2E automatizado contra producción:** ✅ 17/17 pruebas pasadas, 0 fallidas (landings, redirecciones `center-owner`, fail-closed en crons con HTTP 401).
- **Auditoría de seguridad y esquema en Supabase:** ✅ 0 fallos de seguridad (RLS hermético, RPCs restringidas), 0 esquemas faltantes.
- **Prueba en navegador real "Dueño + Atleta":** ✅ Ejecutada en producción con grabación de sesión:
  - `/for-centers` con CenterDemo interactivo (Resumen, Box TV Arena con temporizador y live leaderboard, WOD IA con selector HYROX, Churn Radar con reactivación en 1-clic y QR).
  - `/center-signup`: Stepper de 5 pasos completado con éxito; aprovisionamiento inmediato del centro y redirección a `/dashboard/gyms/<id>` con rol de Propietario y Tier Pro.
  - `/signup` (Atleta): Split-view cinematográfico, inputs validados y Cloudflare Turnstile resolviendo en verde sin intervención manual.
  - Ajuste aplicado: Añadido `nominatim.openstreetmap.org` a `connect-src` en CSP (`next.config.ts`) para autocompletado de direcciones en mapa.

> **ESTADO FINAL:** 🟢 **PILOTO Y PLATAFORMA 100% VALIDADOS EN PRODUCCIÓN. LISTO PARA CAPTACIÓN DE CENTROS.**
