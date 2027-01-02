/**
 * Base de Conocimiento (Knowledge Base) para Rival Coach Online (RAG).
 *
 * Cada documento representa un bloque técnico verificado de metodología deportiva.
 * El retriever selecciona únicamente los chunks más relevantes para la consulta del
 * atleta y su disciplina, manteniendo el contexto limpio, preciso y sin ruido.
 */

export interface KnowledgeChunk {
    id: string;
    title: string;
    disciplines: string[];
    keywords: string[];
    content: string;
}

export const COACH_KNOWLEDGE_BASE: KnowledgeChunk[] = [
    {
        id: 'cross-training-methodology',
        title: 'Metodología CrossFit / Cross Training y WODs (Todos los Niveles)',
        disciplines: ['Cross Training', 'CrossFit', 'General Fitness'],
        keywords: ['cross', 'crossfit', 'wod', 'amrap', 'emom', 'for time', 'metcon', 'rx', 'escalado', 'kipping', 'snatch', 'clean', 'thruster', 'wall ball', 'box jump', 'burpee', 'double under', 'ttb', 'hspu'],
        content: [
            'PRINCIPIOS DE PROGRAMACIÓN CROSSFIT / CROSS TRAINING:',
            '- Formatos válidos: AMRAP (tantas rondas/reps en tiempo fijo), EMOM / E2MOM / E3MOM (trabajo al inicio de cada intervalo), FOR TIME (completar trabajo con time cap realista), CHIPPER (lista secuencial) o FUERZA/HALTEROFILIA + METCON.',
            '- Estructura recomendada (MÍNIMO 60 MINUTOS): Calentamiento y movilidad articular (10-12 min) -> Bloque Técnico/Fuerza u Olímpico (15-20 min) -> Metcon principal (18-22 min) -> Core y vuelta a la calma (8-10 min).',
            '- Escalado obligatorio por nivel (solo en CrossFit se usa Rx):',
            '  * Escalado: barra vacía o cargas ligeras (20-35kg H / 15-25kg M), Ring Rows o dominadas con goma, Single Unders, Step-ups, push-ups en caja/rodillas, técnica prioritaria (RPE 6.5-7.5).',
            '  * Intermedio: cargas moderadas (40-50kg H / 25-35kg M), kipping pull-ups o jumping C2B, mezcla de DU/SU, knees-to-elbows (RPE 7.5-8.5).',
            '  * Rx: cargas Rx estándar (60/42.5kg o superiores en fuerza), C2B/Bar Muscle-ups, TTB, HSPU estrictos/kipping, Double Unders unbroken (RPE 8.5-9.5).',
            '- Abreviaciones estándar: STOH (Shoulder to Overhead), TTB (Toes to Bar), C2B (Chest to Bar), HSPU (Handstand Push Up), DU (Double Unders), WBS (Wall Ball Shot), K2E (Knees to Elbows).',
            '- Si el atleta tiene fatiga alta (>70%), priorizar EMOM aeróbico controlado o técnica ligera en lugar de metcon máximo al fallo.'
        ].join('\n')
    },
    {
        id: 'hyrox-hybrid-methodology',
        title: 'Metodología HYROX y Entrenamiento Híbrido (Todos los Niveles)',
        disciplines: ['Hybrid Training', 'HYROX'],
        keywords: ['hyrox', 'hybrid', 'hibrido', 'híbrido', 'sled', 'trineo', 'skierg', 'ski', 'row', 'remo', 'farmers', 'lunges', 'zancadas', 'wall balls', 'compromised', 'carrera'],
        content: [
            'PRINCIPIOS DE PROGRAMACIÓN HYROX & HYBRID:',
            '- HYROX oficial consta de 8x1km de carrera alternados con 8 estaciones: SkiErg (1000m), Sled Push (50m), Sled Pull (50m), Burpee Broad Jumps (80m), Rowing (1000m), Farmers Carry (200m), Sandbag Lunges (100m), Wall Balls (75/100).',
            '- Clave del entrenamiento híbrido: "Compromised Running" (correr con fatiga muscular acumulada) y pacing aeróbico sostenible (Zona 3-4, evitando explotar en los primeros 15 min).',
            '- Escalado obligatorio por nivel (NO usar "Rx" en HYROX):',
            '  * Escalado (Debut): bloques de 500-600m carrera a ritmo Z2-Z3, Sled Push 75-100kg, Sled Pull 50-75kg, Farmers 2x16/12kg, Sandbag 10kg, Wall Balls 4-6kg (50-60 reps), BBJ 40m.',
            '  * Intermedio (HYROX Open): bloques de 800m-1km a ritmo umbral, Sled Push 125-152kg (H) / 102kg (M), Sled Pull 103kg (H) / 78kg (M), Farmers 2x24/16kg, Sandbag 20/10kg, Wall Balls 6/4kg (75-100 reps).',
            '  * Avanzado (HYROX Pro): 1km a ritmo competición (<4:00-4:30/km), Sled Push 202kg (H) / 152kg (M), Sled Pull 153kg (H) / 103kg (M), Farmers 2x32/24kg, Sandbag 30/20kg, Wall Balls 9/6kg (100 reps) con transiciones <15s.',
            '- En sesiones híbridas, indicar siempre ritmo objetivo (RPE 7-8 o Z3/Z4) y tiempos de transición claros.'
        ].join('\n')
    },
    {
        id: 'strength-hypertrophy-methodology',
        title: 'Metodología de Fuerza, Powerlifting y Gimnasio Convencional (Máquinas, Poleas y Mancuernas)',
        disciplines: ['Gym/Musculación', 'Strength', 'Powerlifting'],
        keywords: ['gym', 'gimnasio', 'convencional', 'maquinas', 'máquinas', 'polea', 'poleas', 'prensa', 'jalon', 'jalón', 'mancuernas', 'musculacion', 'musculación', 'hipertrofia', 'fuerza', 'strength', 'powerlifting', 'pecho', 'espalda', 'pierna', 'piernas', 'hombro', 'biceps', 'triceps', 'gluteo', 'empuje', 'push', 'traccion', 'pull', 'tren inferior', 'tren superior', 'full body', 'sentadilla', 'squat', 'press', 'peso muerto', 'deadlift', 'rir', 'rpe'],
        content: [
            'PRINCIPIOS DE GIMNASIO CONVENCIONAL (MÁQUINAS, POLEAS, MANCUERNAS) Y FUERZA/HIPERTROFIA:',
            '- Duración mínima obligatoria: 60-70 minutos completos bien distribuidos.',
            '- Estructura completa de 60+ min: 1) Calentamiento general + movilidad + 2 series de aproximación (10-12 min) -> 2) Ejercicio compuesto principal en máquina guiada/barra/mancuerna (4 series, descanso 2-3 min) -> 3) 2-3 ejercicios multiarticulares en máquinas/poleas (Prensa de piernas, Jalón al pecho, Remo sentado en polea, Press inclinado en máquina/mancuernas, Hack Squat, Hip Thrust en máquina) -> 4) 2-3 ejercicios de aislamiento en máquinas/poleas (Extensión de cuádriceps, Curl femoral tumbado/sentado, Cruces en polea, Elevaciones laterales, Curl bíceps en polea, Extensión tríceps cuerda) -> 5) Core + vuelta a la calma/estiramientos (8-10 min).',
            '- Parámetros de hipertrofia: 3-4 series x 8-15 reps, tempo controlado (ej. 2-1-2), descansos claros (90-120s compuestos, 60-75s analíticos) y RIR objetivo (RIR 1-2 en avanzados, RIR 2-3 en intermedios, RIR 3-4 en principiantes).',
            '- Escalado multinivel en el mismo entreno (NO usar "Rx" en Gym): Avanzado (cargas altas / %1RM exigente o RPE 8.5-9), Intermedio (carga moderada-alta controlando técnica, RPE 7.5-8), Escalado (peso ligero-cómodo que el atleta pueda mover con rango completo y control total mientras gana fuerza semana a semana, RPE 6-7).',
            '- Si el atleta tiene PRs registrados, úsalos como referencia porcentual; si no tiene PRs, prescribe siempre por RPE/RIR y sensaciones claras.'
        ].join('\n')
    },
    {
        id: 'running-endurance-methodology',
        title: 'Metodología de Running y Resistencia Aeróbica',
        disciplines: ['Running', 'Cardio/Endurance', 'Cycling', 'Swimming'],
        keywords: ['running', 'correr', 'carrera', '5k', '10k', 'media maraton', 'maraton', 'series', 'intervalos', 'fartlek', 'tempo', 'umbral', 'zona', 'z2', 'cardio', 'endurance', 'resistencia', 'bici', 'ciclismo', 'natacion', 'nadar'],
        content: [
            'PRINCIPIOS DE RUNNING Y ENDURANCE:',
            '- Distribución polarizada (80/20): ~80% del volumen semanal en Zona 2 (ritmo conversacional, RPE 4-5) y ~20% en trabajo de calidad (Tempo/Umbral Z4 o Intervalos VO2max Z5).',
            '- Tipos de sesión: Rodaje Base Z2, Fartlek (cambios de ritmo), Tempo Run (20-30 min a ritmo umbral), Intervalos cortos/largos (ej. 6x400m o 5x1000m con recuperación definida).',
            '- No incluir pesas externas dentro de una sesión pura de running salvo técnica de carrera o core breve al finalizar.',
            '- Progresión segura: evitar incrementos bruscos de volumen semanal (>10-15%) para prevenir lesiones por sobreuso.'
        ].join('\n')
    },
    {
        id: 'calisthenics-methodology',
        title: 'Metodología de Calistenia y Dominio Corporal',
        disciplines: ['Calistenia'],
        keywords: ['calistenia', 'calisthenics', 'peso corporal', 'bodyweight', 'dominadas', 'pull up', 'muscle up', 'fondos', 'dips', 'flexiones', 'push up', 'handstand', 'pino', 'plancha', 'front lever', 'pistol', 'barra', 'anillas'],
        content: [
            'PRINCIPIOS DE CALISTENIA:',
            '- PROHIBIDO incluir barras olímpicas, mancuernas o máquinas de gimnasio; trabajar exclusivamente con peso corporal (barra fija, paralelas, anillas, suelo).',
            '- Estructura: Movilidad de muñecas/hombros -> Skill/Habilidad (handstand, L-sit, progresiones de lever) con sistema nervioso fresco -> Fuerza de empuje/tracción/pierna -> Acondicionamiento de core.',
            '- Escalar mediante palancas y progresiones (ej. negativas lentas, bandas, inclinación, tuck/straddle/full) según el nivel del atleta.'
        ].join('\n')
    },
    {
        id: 'ocr-methodology',
        title: 'Metodología OCR (Carreras de Obstáculos — Todos los Niveles)',
        disciplines: ['OCR'],
        keywords: ['ocr', 'spartan', 'obstaculos', 'obstáculos', 'agarre', 'grip', 'cuerda', 'rope', 'suspension', 'monkey', 'cargas', 'carry', 'rig', 'trail', 'hercules'],
        content: [
            'PRINCIPIOS DE OCR (SPARTAN, FARINATO, CARRERAS DE OBSTÁCULOS):',
            '- Combina carrera en terreno variado/desnivel con resistencia de agarre (grip), tracción en suspensión (rigs, monkey bars, anillas, cuerda), cargas incómodas (sandbag/bucket/atlas carry) y burpees/penalizaciones.',
            '- Estructura completa (60-75 min): Calentamiento de muñecas/hombros/tobillos (10 min) -> Fuerza de agarre y suspensión (15 min: Dead Hangs, Towel Pull-ups, Rope Climbs) -> Circuito OCR carrera + obstáculos/carries (25-30 min) -> Core + descompresión de antebrazos y movilidad (10 min).',
            '- Escalado obligatorio por nivel (NO usar "Rx" en OCR):',
            '  * Escalado (Sprint): carrera 400-600m Z2-Z3, Dead Hang 20-30s, Ring Rows / Dominadas asistidas, Farmers Carry 2x12-16kg (60m), Sandbag 10-15kg, 10 burpees de penalización.',
            '  * Intermedio (Super): carrera 800m-1km Z3, Dead Hang con cambios de mano 45s, Pull-ups estrictos / Towel Hangs, Bucket/Sandbag Carry 20-25kg (120m), Rope Climb con pies, 15 burpees.',
            '  * Avanzado (Beast): trail/cuestas 1km+ Z3-Z4, transiciones de rig/nunchucks/pegboard, Rope Climb legless o rápido, Sandbag/Yoke Carry 30-40kg (200m), 30 burpees bajo fatiga.',
            '- Cuidar la progresión de tendones de antebrazo/codo (epicondilitis) si hay fatiga acumulada.'
        ].join('\n')
    },
    {
        id: 'triathlon-methodology',
        title: 'Metodología de Triatlón (Natación, Ciclismo, Carrera y Bricks — Todos los Niveles)',
        disciplines: ['Triatlón', 'Triathlon'],
        keywords: ['triatlon', 'triatlón', 'triathlon', 'ironman', '70.3', 'sprint', 'olimpico', 'olímpico', 'brick', 'transicion', 'transición', 't1', 't2', 'aguas abiertas', 'natacion', 'ciclismo', 'bici', 'rodillo', 'cadencia'],
        content: [
            'PRINCIPIOS DE PROGRAMACIÓN DE TRIATLÓN:',
            '- Integra 3 disciplinas (Natación, Ciclismo, Carrera) más sesiones Brick (Bici -> Carrera inmediata para adaptar piernas y transición T2) y fuerza preventiva de core/cadera.',
            '- Tipos de sesión completa (60-90 min): 1) Sesión Brick (ej. 40 min Bici en Z2-Z3 + transición rápida <2 min + 15-20 min Carrera a ritmo objetivo); 2) Natación técnica + series aeróbicas/umbral; 3) Ciclismo cadencia/FTP; 4) Carrera progresiva o intervalos.',
            '- Estructura obligatoria (MÍNIMO 60 MINUTOS): Calentamiento y movilidad específica (10 min) -> Bloque Técnico/Drills (10-15 min) -> Bloque Principal aeróbico/umbral o Brick Bici+Run (30-40 min) -> Vuelta a la calma y estiramientos (8-10 min).',
            '- Escalado obligatorio por nivel (NO usar "Rx" en Triatlón):',
            '  * Escalado (Distancia Sprint): foco en eficiencia, Z2 conversacional (RPE 5-6), natación 1000-1400m con descansos amplios (25-30s), bici 35-40 min cadencia 80-85 rpm, brick carrera 10-12 min suave.',
            '  * Intermedio (Distancia Olímpica): trabajo polarizado Z2 + bloques Z3/Z4 (umbral), natación 1800-2400m (series 100-200m), bici 45-60 min con intervalos tempo/FTP, brick carrera 15-20 min a ritmo 10k.',
            '  * Avanzado (Media Distancia 70.3 / Ironman): alto volumen específico y ritmo de competición, natación 2800-3500m (CSS / ritmo umbral), bici 60-90 min con bloques Z4/sweet spot (cadencia 85-95 rpm), brick carrera 20-30 min a ritmo objetivo + estrategia de hidratación/carbohidratos (60-90g/h).'
        ].join('\n')
    },
    {
        id: 'recovery-fatigue-safety',
        title: 'Recuperación, Fatiga, Movilidad y Seguridad',
        disciplines: ['Mobility/Yoga', 'General Fitness'],
        keywords: ['fatiga', 'cansado', 'descanso', 'recuperacion', 'recuperación', 'deload', 'descarga', 'sueño', 'dormir', 'movilidad', 'estirar', 'yoga', 'dolor', 'lesion', 'lesión', 'molestia', 'rodilla', 'hombro', 'espalda', 'lumbar', 'progreso', 'evalua', 'analisis', 'análisis'],
        content: [
            'PROTOCOLO DE RECUPERACIÓN Y SEGURIDAD:',
            '- Fatiga < 50%: luz verde para intensidad alta o búsqueda de progresión.',
            '- Fatiga 50-75%: mantener estímulo moderado (RPE 7-8), cuidar técnica y volumen.',
            '- Fatiga > 75% o mal descanso/estrés alto: recomendar descarga activa (movilidad, Zona 2 suave 25-35 min, técnica ligera) y priorizar sueño (7-9h) e hidratación.',
            '- SEGURIDAD ANTE DOLOR O LESIÓN: Un coach virtual NUNCA diagnostica lesiones ni prescribe rehabilitación clínica. Ante dolor agudo, pinchazo articular, lesión recurrente o condición médica, recomendar pausar el ejercicio doloroso y acudir a un fisioterapeuta o coach en la sección Profesionales de RivalFit o escribir al CEO & Coach.'
        ].join('\n')
    }
];

/**
 * Normaliza texto eliminando tildes y pasando a minúsculas para matching robusto.
 */
function normalizeText(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Detecta la disciplina solicitada en el mensaje del atleta, o usa su disciplina principal.
 */
/** Maps a raw profile sport value (DB string) to a clean display name for the LLM. */
function normalizeSportFromProfile(raw: string | null | undefined): string | null {
    if (!raw) return null;
    const r = raw.toLowerCase();
    if (/triat|ironman|70\.3/.test(r)) return 'Triatlón';
    if (/hyrox/.test(r)) return 'HYROX';
    if (/ocr|spartan|obstacul/.test(r)) return 'OCR';
    if (/calistenia|calisthenics/.test(r)) return 'Calistenia';
    if (/hybrid|hibrid|functional/.test(r)) return 'Hybrid Training';
    if (/cross|wod|crossfit/.test(r)) return 'Cross Training';
    if (/powerlifting|powerlifter/.test(r)) return 'Powerlifting';
    if (/gym|gimnasio|musculacion|hipertrofia|bodybuilding|fuerza|strength/.test(r)) return 'Gym/Musculación';
    if (/running|correr|trail|maraton|atletismo|fondo/.test(r)) return 'Running';
    if (/ciclismo|bici|cycling/.test(r)) return 'Cycling';
    if (/natacion|nadar|swim|acuatico/.test(r)) return 'Swimming';
    if (/futbol|football|soccer/.test(r)) return 'Fútbol';
    if (/basket|baloncesto|basketball/.test(r)) return 'Baloncesto';
    if (/padel|pádel|tenis|tennis|squash|racket/.test(r)) return 'Pádel / Tenis';
    if (/yoga|pilates|movilidad|flexibilidad/.test(r)) return 'Mobility/Yoga';
    if (/box|mma|judo|karate|marcial|lucha|bjj|muay/.test(r)) return 'Artes Marciales';
    if (/cardio|endurance|resistencia/.test(r)) return 'Cardio/Endurance';
    // Return raw with first letter uppercase if no match — LLM will handle it
    return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function detectRequestedSport(userMessage: string, fallbackSport?: string | null): string {
    const msg = normalizeText(userMessage);

    // Keyword detection from message (highest priority)
    if (msg.includes('triatlon') || msg.includes('triathlon') || msg.includes('ironman') || msg.includes('70.3') || msg.includes('brick')) return 'Triatlón';
    if (msg.includes('hyrox')) return 'HYROX';
    if (msg.includes('ocr') || msg.includes('spartan') || msg.includes('obstacul')) return 'OCR';
    if (msg.includes('calistenia') || msg.includes('calisthenics') || (msg.includes('peso') && msg.includes('corporal'))) return 'Calistenia';
    if (msg.includes('hybrid') || msg.includes('hibrid')) return 'Hybrid Training';
    if (msg.includes('cross') || msg.includes('wod') || msg.includes('metcon')) return 'Cross Training';
    if (msg.includes('powerlifting') || (msg.includes('fuerza') && !msg.includes('calistenia'))) return 'Strength';
    if (
        msg.includes('gym') || msg.includes('gimnasio') || msg.includes('maquina') ||
        msg.includes('polea') || msg.includes('prensa') || msg.includes('mancuerna') ||
        msg.includes('musculacion') || msg.includes('hipertrofia') || msg.includes('pecho') ||
        msg.includes('espalda') || msg.includes('pierna') || msg.includes('bicep') ||
        msg.includes('tricep') || msg.includes('push') || msg.includes('pull') ||
        msg.includes('tren inferior') || msg.includes('tren superior') || msg.includes('full body')
    ) return 'Gym/Musculación';
    if (msg.includes('running') || msg.includes('correr') || msg.includes('carrera') || msg.includes('maraton') || msg.includes('trail') || msg.includes('5k') || msg.includes('10k')) return 'Running';
    if (msg.includes('ciclismo') || msg.includes('bici') || msg.includes('cycling')) return 'Cycling';
    if (msg.includes('natacion') || msg.includes('nadar') || msg.includes('swim')) return 'Swimming';
    if (msg.includes('futbol') || msg.includes('football') || msg.includes('soccer')) return 'Fútbol';
    if (msg.includes('basket') || msg.includes('baloncesto') || msg.includes('basketball')) return 'Baloncesto';
    if (msg.includes('padel') || msg.includes('tenis') || msg.includes('tennis') || msg.includes('squash')) return 'Pádel / Tenis';
    if (msg.includes('yoga') || msg.includes('movilidad') || msg.includes('estiramiento') || msg.includes('descarga') || msg.includes('pilates')) return 'Mobility/Yoga';
    if (msg.includes('boxeo') || msg.includes('boxing') || msg.includes('mma') || msg.includes('judo') || msg.includes('marcial') || msg.includes('muay')) return 'Artes Marciales';
    if (msg.includes('cardio') || msg.includes('endurance') || msg.includes('resistencia')) return 'Cardio/Endurance';

    // Fallback: normalize the user's profile sport
    return normalizeSportFromProfile(fallbackSport) ?? 'Cross Training';
}

/**
 * Retriever RAG: devuelve los top-K chunks más relevantes para la pregunta y disciplina.
 */
export function retrieveRelevantKnowledge(
    userMessage: string,
    detectedSport: string,
    fatiguePct: number = 0,
    topK: number = 3
): KnowledgeChunk[] {
    const normalizedMsg = normalizeText(userMessage);

    const scored = COACH_KNOWLEDGE_BASE.map((chunk) => {
        let score = 0;

        // Match por disciplina detectada
        if (chunk.disciplines.some((d) => normalizeText(d) === normalizeText(detectedSport))) {
            score += 5;
        }

        // Match por palabras clave en el mensaje del usuario
        for (const kw of chunk.keywords) {
            const normKw = normalizeText(kw);
            if (normalizedMsg.includes(normKw)) {
                score += normKw.length > 4 ? 3 : 2;
            }
        }

        // Si el atleta tiene fatiga elevada, subir relevancia del protocolo de recuperación
        if (chunk.id === 'recovery-fatigue-safety' && fatiguePct >= 65) {
            score += 3;
        }

        return { chunk, score };
    });

    const selected = scored
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, topK)
        .map((item) => item.chunk);

    // Garantizar al menos el protocolo de seguridad + disciplina base si el mensaje es muy corto ("hola", "qué entreno hoy")
    if (selected.length === 0) {
        return [COACH_KNOWLEDGE_BASE[0], COACH_KNOWLEDGE_BASE[COACH_KNOWLEDGE_BASE.length - 1]];
    }

    return selected;
}
