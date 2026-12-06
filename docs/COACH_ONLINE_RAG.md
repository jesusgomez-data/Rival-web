# Rival Coach Online — Arquitectura RAG Personalizada

Este documento describe cómo está diseñado, asegurado y desplegado el **Coach Virtual (RAG)** de la sección **Coach Online** (`/dashboard/coach`) en RivalFit.

---

## 1. Principios de Diseño

1. **Dominio Estricto (Solo Entrenamiento):** El asistente responde exclusivamente sobre entrenamiento físico, programación deportiva, técnica, progreso personal, recuperación/fatiga y hábitos deportivos básicos. Rechaza con amabilidad temas ajenos (política, programación, finanzas, etc.) y bloquea intentos de *prompt injection* o consultas sobre otros usuarios.
2. **Aislamiento Total por Atleta (Zero Data Leakage):** Todo el contexto del usuario se consulta **exclusivamente en el servidor** usando `supabase.auth.getUser()` y filtrando cada tabla por `user.id`. El cliente nunca puede inyectar ni falsificar un `userId` ni ver datos de otro atleta.
3. **Cero Alucinaciones:** El prompt prohíbe explícitamente inventar PRs, pesos levantados, entrenamientos pasados o métricas que no estén en el contexto verificado. Si un dato falta, el Coach lo indica con claridad e invita a registrarlo en **Mis Marcas**.
4. **Escalado Humano Activo:** Cuando una duda excede al Coach Virtual (lesiones, dolor agudo, patologías médicas, seguimiento 1 a 1 o falta de información), en lugar de responder simplemente "no sé", recomienda:
   - La sección **Profesionales** de RivalFit (`/dashboard/gyms?type=personal_trainer`).
   - Escribir directamente al **CEO y Coach de RivalFit** (`RIVAL_CONTACT.ceoCoachEmail`, configurable con `NEXT_PUBLIC_CEO_COACH_EMAIL`, por defecto `soporte@rivalfit.app`).
5. **100% Gratuito y Resiliente:** Usa una cadena de modelos gratuitos con fallback automático entre modelos y entre proveedores.

---

## 2. Arquitectura y Flujo de Datos

```
Usuario en /dashboard/coach (page.tsx)
   │
   ▼  Server Action: generateCoachResponse(userMessage, _, history)
app/dashboard/coach/ai-actions.ts
   │
   ├─► 1. Auth & Context Retrieval (lib/coach-rag.ts)
   │      Consulta en paralelo (Promise.allSettled) filtrada por user.id:
   │      • profiles (nivel, disciplina, modalidades, stats, featured_rms, bio)
   │      • workouts (últimos 30 días: volumen, RPE, peso máximo)
   │      • workout_sets (PRs reales con is_pr = true)
   │      • wod_completions & class_results (WODs y clases recientes)
   │      • posts (últimas 6 publicaciones del propio atleta)
   │      • daily_checkins (energía, sueño, agujetas recientes)
   │      • scheduled_workouts (próximos entrenos agendados)
   │      • user_goals (objetivos personales)
   │      • organizations (muestra pública de profesionales disponibles)
   │
   ├─► 2. Guardrail Determinista de Dominio (evaluateDomainGuard)
   │      • Off-topic / prompt-injection → respuesta amable sin gastar cuota ni LLM
   │      • Alerta médica / lesión → fuerza escalado humano y desactiva WOD intenso
   │
   ├─► 3. Control de Cuota Anti-Abuso (lib/ai-usage.ts)
   │      • Máximo 5 preguntas al día por usuario (feature: 'coach')
   │      • Máximo 1 entrenamiento recomendado al día (feature: 'coach_workout')
   │      • Hard enforcement en servidor + instrucción en prompt
   │      • Solo registra uso si el LLM responde con éxito
   │      • Hook hasUnlimitedCoachPlan() listo para futura versión de pago ilimitada
   │
   ├─► 4. Knowledge Base RAG (lib/coach-knowledge.ts)
   │      • Detecta disciplina (Cross Training, HYROX, Hybrid, Gym, Strength,
   │        Running, Calistenia, OCR, Movilidad/Recuperación)
   │      • Selecciona los top-3 bloques técnicos más relevantes según consulta + fatiga
   │
   └─► 5. Cadena Multi-Modelo Gratuita (lib/coach-llm.ts)
          [1] Google Gemini: gemini-2.5-flash (primario, gratis, JSON nativo, ~1.4s)
                └─ si falla / rate-limit / timeout ─►
          [2] Groq: openai/gpt-oss-120b (respaldo cross-provider, 120B, ~0.7s, gratis)
                └─ si falla ─►
          [3] Groq: openai/gpt-oss-20b (respaldo ultrarrápido, ~0.25s, gratis)
                └─ parseCoachJsonResponse() valida JSON y normaliza salida
```

---

## 3. Archivos Clave

| Archivo | Responsabilidad |
|---|---|
| `lib/coach-knowledge.ts` | Base de conocimiento metodológica por disciplina + detector de deporte + retriever top-K. |
| `lib/coach-rag.ts` | Recuperación aislada de datos del atleta en Supabase, cálculo de fatiga, guardrail de dominio y generador de System Prompt. |
| `lib/coach-llm.ts` | Cliente resiliente multi-modelo (`Gemini 2.5 Flash → Groq GPT-OSS 120B → Groq GPT-OSS 20B`) y parser JSON tolerante a fallos. |
| `lib/ai-usage.ts` | Control de cuota diaria (`canUseDailyFeature`, `recordDailyUsage`) que no penaliza errores de proveedor. |
| `lib/contact.ts` | Fuente única de verdad para `RIVAL_CONTACT.ceoCoachEmail`. |
| `app/dashboard/coach/ai-actions.ts` | Server Actions `generateCoachResponse` y `getCoachRagSummary`. |
| `app/dashboard/coach/page.tsx` | Interfaz de Coach Online con badge de contexto RAG, tarjetas de escalado humano (Profesionales / CEO) y soporte completo Light/Dark Mode. |
| `tests/coach-rag.test.ts` | Suite unitaria de guardrails, retrieval RAG y parser JSON. |

---

## 4. Variables de Entorno

Ya soportadas en `.env.local` y Vercel:

- `GROQ_API_KEY`: Proveedor primario gratuito (https://console.groq.com).
- `GEMINI_API_KEY`: Proveedor de respaldo gratuito (https://aistudio.google.com).
- `NEXT_PUBLIC_CEO_COACH_EMAIL` *(opcional)*: Correo directo del CEO & Coach. Si no se define, usa `soporte@rivalfit.app`.

---

## 5. Cómo Escalar en el Futuro (Fase 2 opcional)

Esta arquitectura está preparada para crecer sin reescribir la UI ni las Server Actions:
- **Memoria vectorial (`pgvector`):** Sustituir `retrieveRelevantKnowledge()` en `lib/coach-knowledge.ts` por búsqueda semántica en Supabase `pgvector` si en el futuro se cargan cientos de PDFs o manuales internos de programación.
- **Historial persistente de chat:** Guardar los turnos en una tabla `coach_messages` filtrada por `user_id` con RLS para mantener conversaciones entre sesiones.
- **Cuotas por plan:** Ajustar `dailyLimit` en `ai-actions.ts` según `subscription_tier` (`free`, `pro`, `elite`, `is_colaborador`).
