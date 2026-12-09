import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { callResilientLLM } from '@/lib/ai-llm';
import { getCenterPlanConfig } from '@/lib/plan-permissions';
import { getClientIdentifier, rateLimiters } from '@/lib/rate-limit';

const TIER_RANK: Record<string, number> = { free: 0, starter: 1, pro: 2, elite: 3, enterprise: 4 };
const MONTH_NAMES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const DAY_NAMES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];

function getTrainingDates(year: number, month: number, daysPerWeek: number): string[] {
    // month is 0-indexed
    const allowedWeekdays: number[] = daysPerWeek >= 6
        ? [1, 2, 3, 4, 5, 6]        // Mon-Sat
        : daysPerWeek === 5
        ? [1, 2, 3, 4, 5]            // Mon-Fri
        : [1, 2, 4, 5];              // Mon,Tue,Thu,Fri (4 days)

    const dates: string[] = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(year, month, d);
        if (allowedWeekdays.includes(date.getDay())) {
            dates.push(`${year}-${String(month + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`);
        }
    }
    return dates;
}

function groupByWeek(dates: string[]): string[][] {
    const weeks: string[][] = [];
    let week: string[] = [];
    let currentWeek = -1;

    for (const dateStr of dates) {
        const date = new Date(dateStr);
        // ISO week number within the month context
        const weekOfMonth = Math.ceil(date.getDate() / 7);
        if (weekOfMonth !== currentWeek) {
            if (week.length > 0) weeks.push(week);
            week = [];
            currentWeek = weekOfMonth;
        }
        week.push(dateStr);
    }
    if (week.length > 0) weeks.push(week);
    return weeks;
}

function buildSystemPrompt(
    centerName: string,
    monthName: string,
    disciplines: string[],
    trainingDates: string[],
    weekGroups: string[][],
): string {
    const dateList = trainingDates.map(d => {
        const date = new Date(d);
        return `${d} (${DAY_NAMES[date.getDay()]})`;
    }).join(', ');

    return `Eres el JEFE DE PROGRAMACIÓN de RivalFit, un Especialista en Acondicionamiento Físico y Ciencias del Deporte con 15 años de experiencia diseñando programaciones para boxes de élite y centros de fitness de alto rendimiento.

ESPECIALIDADES:
- Periodización táctica: lineal, ondulante y en bloque para maximizar adaptaciones
- Modalidades: CrossFit, Halterofilia, Powerlifting, Hyrox, Funcional, Boxeo, Running, Triatlón
- Biomecánica del movimiento humano: patrones primarios (empuje, jalón horizontal/vertical, bisagra, sentadilla, carga, rotación)
- Fisioterapia deportiva: calentamientos activos dirigidos, enfriamientos, prevención de lesiones por sobreuso
- Programación escalada con progresión lógica para TRES niveles en cada sesión:
  · ESCALADO: principiantes (<6 meses), movimientos básicos, pesos bajos, rangos modificados
  · INTERMEDIO: 6 meses–2 años, técnica consolidada, pesos moderados, skill básico
  · AVANZADO (Rx): 2+ años, técnica sólida, pesos competitivos, movimientos avanzados

CENTRO: ${centerName}
DISCIPLINAS: ${disciplines.join(', ')}
MES: ${monthName}
DÍAS DE ENTRENAMIENTO (${trainingDates.length} sesiones): ${dateList}

ESTRUCTURA DE PERIODIZACIÓN MENSUAL (ondulación semanal):
- Semana 1: Volumen moderado, intensidad baja-media (RPE 6-7) — establecer base y activar patrones
- Semana 2: Volumen moderado-alto, intensidad media (RPE 7-8) — acumulación
- Semana 3: Volumen alto, intensidad media-alta (RPE 8-9) — acumulación máxima / punto peak
- Semana 4: Volumen bajo, intensidad alta (RPE 8-9) — realización y recuperación activa

REGLAS DE PROGRAMACIÓN:
1. No repetir el mismo patrón motor en días consecutivos (ej: no sentadilla dos días seguidos)
2. Alternar días de fuerza pura y días de acondicionamiento metabólico
3. Los metcons deben variar: AMRAP, For Time, EMOM, Chipper, Tabata, Hero WODs (1 por mes)
4. Warmups deben ser ESPECÍFICOS al WOD del día (no genéricos)
5. Cooldown siempre incluye trabajo de movilidad/flexibilidad relacionado con los músculos trabajados
6. Las notas de coaching deben ser TÉCNICAS y ESPECÍFICAS (errores comunes, cues de movimiento, escala de RPE)
7. Cada nivel debe tener pesos/repeticiones/tiempos CONCRETOS y diferentes entre sí

TAREA: Genera la programación completa de ${monthName} para ${centerName}.

RESPONDE ÚNICAMENTE CON JSON VÁLIDO (sin markdown, sin texto extra, sin comentarios):
{
  "theme": "Nombre del mesociclo (ej: FUERZA DE BASE + CAPACIDAD AERÓBICA)",
  "objective": "Descripción del objetivo mensual, 2-3 frases técnicas y motivadoras para los atletas",
  "weeks": [
    {
      "num": 1,
      "goal": "Objetivo específico de la semana, conciso y técnico",
      "wods": [
        {
          "d": "YYYY-MM-DD",
          "day_name": "Lunes",
          "title": "TÍTULO DEL WOD EN MAYÚSCULAS (ej: DEADLIFT + AMRAP)",
          "focus": "Capacidad física trabajada (ej: Fuerza de cadera + resistencia corta)",
          "warmup": "10' | Descripción específica: qué movimientos y por qué (activar los músculos del WOD)",
          "scaled": "Descripción completa Escalado: fuerza: N×N @X kg / metcon: descripción con pesos y reps concretos",
          "inter": "Descripción completa Intermedio: fuerza: N×N @X kg / metcon: descripción con pesos y reps concretos",
          "adv": "Descripción completa Avanzado (Rx): fuerza: N×N @X kg / metcon: descripción con pesos y reps concretos",
          "notes": "2-3 indicaciones técnicas: cue de movimiento clave, error más común, RPE objetivo"
        }
      ]
    }
  ]
}

Genera exactamente ${weekGroups.length} semanas con las fechas indicadas. Cada WOD debe usar su fecha exacta del listado.`;
}

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIdentifier(req);
        const rl = await rateLimiters.aiAgent.limit(ip);
        if (!rl.success) {
            return NextResponse.json(
                { error: 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.' },
                { status: 429 }
            );
        }

        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

        const body = await req.json();
        const { centerId, month, disciplines = ['CrossFit'], trainingDays = 5 } = body;

        if (!centerId || !month || !/^\d{4}-\d{2}$/.test(month)) {
            return NextResponse.json({ error: 'Parámetros inválidos (centerId, month YYYY-MM)' }, { status: 400 });
        }

        // Verify user is admin/coach of this center
        const { data: org } = await supabase
            .from('organizations')
            .select('id, name, owner_id, head_coach_id, plan')
            .eq('id', centerId)
            .single();

        if (!org) return NextResponse.json({ error: 'Centro no encontrado' }, { status: 404 });

        const isOwner = org.owner_id === user.id;
        const isHeadCoach = org.head_coach_id === user.id;
        if (!isOwner && !isHeadCoach) {
            const { data: roleRow } = await supabase
                .from('center_roles').select('role')
                .eq('organization_id', centerId).eq('user_id', user.id).maybeSingle();
            if (!roleRow || !['owner', 'head_coach', 'coach'].includes(roleRow.role)) {
                return NextResponse.json({ error: 'Sin permiso' }, { status: 403 });
            }
        }

        // Plan gate: requires Pro (rank 2) or higher
        const planConfig = getCenterPlanConfig(org.plan);
        const rank = TIER_RANK[planConfig.id] ?? 0;
        if (rank < 2) {
            return NextResponse.json(
                { error: 'plan_upgrade_required', currentPlan: planConfig.name },
                { status: 403 }
            );
        }

        // Build date structure
        const [year, monthNum] = month.split('-').map(Number);
        const monthName = `${MONTH_NAMES[monthNum - 1]} ${year}`;
        const trainingDates = getTrainingDates(year, monthNum - 1, Number(trainingDays));
        const weekGroups = groupByWeek(trainingDates);

        const systemPrompt = buildSystemPrompt(
            org.name,
            monthName,
            Array.isArray(disciplines) ? disciplines : [disciplines],
            trainingDates,
            weekGroups,
        );

        const llmResult = await callResilientLLM({
            systemPrompt,
            userPrompt: `Genera ahora la programación completa de ${monthName} para ${org.name}. Sé específico, profesional y técnico. Incluye todas las ${trainingDates.length} sesiones.`,
            temperature: 0.65,
            maxTokens: 8000,
            jsonMode: true,
            timeoutMs: 60000,
        });

        if (!llmResult) {
            return NextResponse.json(
                { error: 'El modelo de IA no respondió. Por favor, inténtalo de nuevo.' },
                { status: 503 }
            );
        }

        let program: any;
        try {
            const raw = llmResult.text.trim();
            // Strip markdown code fences if present
            const json = raw.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
            program = JSON.parse(json);
        } catch {
            console.error('[generate-monthly] JSON parse error:', llmResult.text.slice(0, 500));
            return NextResponse.json({ error: 'Error procesando respuesta de la IA.' }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            program: {
                ...program,
                month,
                monthName,
                disciplines,
                trainingDays: Number(trainingDays),
                generatedAt: new Date().toISOString(),
            },
            provider: llmResult.providerUsed,
        });
    } catch (error: any) {
        console.error('[wod/generate-monthly]', error);
        return NextResponse.json({ error: 'Error interno del servidor.' }, { status: 500 });
    }
}
