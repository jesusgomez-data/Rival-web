export type CompetitionSportType =
    | 'CROSSFIT'
    | 'HYROX'
    | 'RUNNING'
    | 'TRIATHLON'
    | 'OCR'
    | 'PADEL'
    | 'FOOTBALL'
    | 'BASEBALL'
    | 'VOLLEYBALL'
    | 'CYCLING'
    | 'SWIMMING'
    | 'COMBAT'
    | 'HYBRID'
    | 'OTHER';

export interface Competition {
    id: string;
    name: string;
    organizer: string;
    type: CompetitionSportType;
    date: string;
    location: string;
    image_url: string;
    registration_url?: string;
    description?: string;
    distance_km?: number;
    is_featured?: boolean;
}

export const COMPETITION_SPORT_META: Record<
    CompetitionSportType,
    { label: string; shortLabel: string }
> = {
    CROSSFIT: { label: 'CrossFit', shortLabel: 'CrossFit' },
    HYROX: { label: 'HYROX', shortLabel: 'HYROX' },
    RUNNING: { label: 'Running y Maratones', shortLabel: 'Running' },
    TRIATHLON: { label: 'Triatlón', shortLabel: 'Triatlón' },
    OCR: { label: 'OCR / Obstáculos', shortLabel: 'OCR' },
    PADEL: { label: 'Pádel', shortLabel: 'Pádel' },
    FOOTBALL: { label: 'Fútbol', shortLabel: 'Fútbol' },
    BASEBALL: { label: 'Béisbol', shortLabel: 'Béisbol' },
    VOLLEYBALL: { label: 'Voleibol', shortLabel: 'Voleibol' },
    CYCLING: { label: 'Ciclismo', shortLabel: 'Ciclismo' },
    SWIMMING: { label: 'Natación', shortLabel: 'Natación' },
    COMBAT: { label: 'Boxeo / MMA', shortLabel: 'Combate' },
    HYBRID: { label: 'Hybrid', shortLabel: 'Hybrid' },
    OTHER: { label: 'Otros', shortLabel: 'Otros' },
};

export const COMPETITION_FILTER_ORDER: Array<'ALL' | CompetitionSportType> = [
    'ALL',
    'CROSSFIT',
    'HYROX',
    'RUNNING',
    'TRIATHLON',
    'OCR',
    'PADEL',
    'FOOTBALL',
    'BASEBALL',
    'VOLLEYBALL',
    'CYCLING',
    'SWIMMING',
    'COMBAT',
    'OTHER',
];

export function getCompetitionTypeLabel(type: string): string {
    const key = (type || 'OTHER').toUpperCase() as CompetitionSportType;
    return COMPETITION_SPORT_META[key]?.shortLabel || type;
}

/**
 * Calendario curado de próximas competiciones multideporte.
 * Las fechas se proyectan automáticamente al próximo ciclo anual si ya pasaron,
 * garantizando que el calendario siempre muestre próximos eventos vigentes.
 */
export const COMPETITIONS_DATA: Competition[] = [
    // ── CROSSFIT ─────────────────────────────────────────────────────────────
    {
        id: 'cf-open',
        name: 'CrossFit Open',
        organizer: 'CrossFit Games',
        type: 'CROSSFIT',
        date: '2027-02-25',
        location: 'Global · Online y Boxes Afiliados',
        image_url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://games.crossfit.com/',
        description: 'La mayor competición mundial de fitness funcional. 3 semanas de WODs clasificatorios abiertos a todos los niveles.',
        is_featured: true,
    },
    {
        id: 'cf-madrid-championship',
        name: 'Madrid CrossFit Championship',
        organizer: 'Madrid Championship',
        type: 'CROSSFIT',
        date: '2027-09-10',
        location: 'Madrid, España',
        image_url: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://madridchampionship.com/',
        description: 'Evento presencial de referencia en Europa con categorías Élite, Rx, Intermedio, Máster y Equipos.',
        is_featured: true,
    },

    // ── HYROX ────────────────────────────────────────────────────────────────
    {
        id: 'hyrox-barcelona',
        name: 'HYROX Barcelona',
        organizer: 'HYROX Spain',
        type: 'HYROX',
        date: '2027-04-17',
        location: 'Fira de Barcelona, España',
        image_url: 'https://images.unsplash.com/photo-1599058945522-28d584b6f0ff?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://hyrox.es/',
        description: '8 km de carrera alternados con 8 estaciones funcionales: SkiErg, Sled Push/Pull, Burpees, Remo, Farmers, Lunges y Wall Balls.',
        is_featured: true,
    },
    {
        id: 'hyrox-cdmx',
        name: 'HYROX Ciudad de México',
        organizer: 'HYROX LATAM',
        type: 'HYROX',
        date: '2027-05-08',
        location: 'Ciudad de México, México',
        image_url: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://hyrox.com/',
        description: 'La carrera fitness indoor más grande de Latinoamérica en modalidades Open, Pro, Doubles y Relay.',
    },

    // ── RUNNING & MARATONES ──────────────────────────────────────────────────
    {
        id: 'run-zurich-madrid',
        name: 'Zurich Rock ’n’ Roll Running Series Madrid',
        organizer: 'Mapoma',
        type: 'RUNNING',
        date: '2027-04-25',
        location: 'Madrid, España',
        image_url: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://rocknrollmadridrun.com/',
        description: 'Maratón, Media Maratón y 10K por las principales avenidas de Madrid con más de 40.000 corredores.',
        is_featured: true,
    },
    {
        id: 'run-maraton-valencia',
        name: 'Maratón Valencia Trinidad Alfonso',
        organizer: 'SD Correcaminos',
        type: 'RUNNING',
        date: '2027-12-05',
        location: 'Valencia, España',
        image_url: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.valenciaciudaddelrunning.com/',
        description: 'Uno de los circuitos de 42K más rápidos del mundo, homologado World Athletics Platinum Label.',
    },
    {
        id: 'run-caf-caracas',
        name: 'Maratón CAF Caracas',
        organizer: 'CAF',
        type: 'RUNNING',
        date: '2027-03-21',
        location: 'Caracas, Venezuela',
        image_url: 'https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.caf.com/es/especiales/maraton-caf/',
        description: '42K y 21K certificada por World Athletics y AIMS, referente del fondo en Latinoamérica.',
    },

    // ── TRIATLÓN ─────────────────────────────────────────────────────────────
    {
        id: 'tri-ironman-703-valencia',
        name: 'IRONMAN 70.3 Valencia',
        organizer: 'IRONMAN',
        type: 'TRIATHLON',
        date: '2027-04-18',
        location: 'Valencia, España',
        image_url: 'https://images.unsplash.com/photo-1530549387789-4c1017266635?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.ironman.com/',
        description: '1.9 km de natación en la Marina, 90 km de ciclismo rápido y 21.1 km de carrera junto a la Ciudad de las Artes.',
        is_featured: true,
    },
    {
        id: 'tri-zarautz',
        name: 'Triatlón de Zarautz',
        organizer: 'Zarauzko Triatloia',
        type: 'TRIATHLON',
        date: '2027-06-12',
        location: 'Zarautz, País Vasco',
        image_url: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.zarauzkotriatloia.com/',
        description: 'Prueba mítica de media distancia con travesía a nado desde Getaria, puertos exigentes y meta multitudinaria.',
    },

    // ── OCR ──────────────────────────────────────────────────────────────────
    {
        id: 'ocr-spartan-madrid',
        name: 'Spartan Race Madrid',
        organizer: 'Spartan Spain',
        type: 'OCR',
        date: '2027-05-15',
        location: 'San Agustín del Guadalix, Madrid',
        image_url: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://es.spartan.com/',
        description: 'Formatos Sprint 5K, Super 10K y Beast 21K con obstáculos de agarre, barro, muros y cargas.',
    },

    // ── PÁDEL ────────────────────────────────────────────────────────────────
    {
        id: 'padel-premier-madrid',
        name: 'Premier Padel Madrid P1 · Circuito Amateur & Pro',
        organizer: 'Premier Padel / FEP',
        type: 'PADEL',
        date: '2027-09-03',
        location: 'Madrid, España',
        image_url: 'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://premierpadel.com/',
        description: 'Gran cita internacional del pádel profesional y torneos paralelos federados por categorías.',
    },
    {
        id: 'padel-open-barcelona',
        name: 'Open Pádel Rival Series · Dobles Mixto y Masculino',
        organizer: 'Circuito Pádel España',
        type: 'PADEL',
        date: '2027-03-27',
        location: 'Barcelona, España',
        image_url: 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.padelfederacion.es/',
        description: 'Torneo abierto por niveles (1ª a 4ª categoría) con fase de grupos garantizada y cuadro eliminatorio.',
    },

    // ── FÚTBOL ───────────────────────────────────────────────────────────────
    {
        id: 'football-copa-7-madrid',
        name: 'Torneo Fútbol 7 Metropolitano',
        organizer: 'Liga Amateur F7',
        type: 'FOOTBALL',
        date: '2027-03-14',
        location: 'Madrid, España',
        image_url: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.rfef.es/',
        description: 'Campeonato de Fútbol 7 para equipos amateurs y corporativos con arbitraje federado y estadísticas.',
    },
    {
        id: 'football-copa-playa',
        name: 'Torneo Fútbol Playa Costa del Sol',
        organizer: 'Beach Soccer Tour',
        type: 'FOOTBALL',
        date: '2027-07-10',
        location: 'Málaga, España',
        image_url: 'https://images.unsplash.com/photo-1518604666860-9ed391f76460?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://beachsoccer.com/',
        description: 'Competición veraniega 5v5 sobre arena en categorías masculina, femenina y sub-23.',
    },

    // ── BÉISBOL ──────────────────────────────────────────────────────────────
    {
        id: 'baseball-serie-caribe',
        name: 'Torneo Abierto de Béisbol y Sóftbol Amateur',
        organizer: 'WBSC / Ligas Regionales',
        type: 'BASEBALL',
        date: '2027-04-10',
        location: 'Caracas · Valencia · Madrid',
        image_url: 'https://images.unsplash.com/photo-1508344928928-7165b67de128?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.wbsc.org/',
        description: 'Copa primavera de béisbol y sóftbol modificado para clubes independientes y ligas locales.',
    },
    {
        id: 'baseball-copa-iberica',
        name: 'Copa Ibérica de Béisbol Clubes',
        organizer: 'RFEBS',
        type: 'BASEBALL',
        date: '2027-06-19',
        location: 'Barcelona y Valencia, España',
        image_url: 'https://images.unsplash.com/photo-1562077772-3bd90403f7f0?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.rfebs.es/',
        description: 'Encuentro anual de clubes de béisbol en categoría sénior y juvenil con formato round-robin y finales.',
    },

    // ── VOLEIBOL ─────────────────────────────────────────────────────────────
    {
        id: 'volley-madison-beach',
        name: 'Circuito Nacional de Vóley Playa',
        organizer: 'RFEVB / Beach Volley Tour',
        type: 'VOLLEYBALL',
        date: '2027-05-29',
        location: 'Alicante y Valencia, España',
        image_url: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.rfevb.com/',
        description: 'Pruebas puntuables de vóley playa 2x2 y torneos populares 4x4 mixto en la costa mediterránea.',
    },
    {
        id: 'volley-indoor-open',
        name: 'Open Indoor de Voleibol 6v6',
        organizer: 'Ligas Urbanas Voleibol',
        type: 'VOLLEYBALL',
        date: '2027-03-28',
        location: 'Madrid, España',
        image_url: 'https://images.unsplash.com/photo-1592656094267-764a45160876?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.rfevb.com/',
        description: 'Torneo de fin de semana en pabellón cubierto para equipos federados y amateurs.',
    },

    // ── CICLISMO ─────────────────────────────────────────────────────────────
    {
        id: 'cycling-quebrantahuesos',
        name: 'Marcha Cicloturista Quebrantahuesos',
        organizer: 'Peña Ciclista Edelweiss',
        type: 'CYCLING',
        date: '2027-06-19',
        location: 'Sabiñánigo, Pirineos',
        image_url: 'https://images.unsplash.com/photo-1541625602330-2277a4c46182?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.quebrantahuesos.com/',
        description: '200 km y 3.500 m de desnivel positivo coronando Somport, Marie Blanque, Portalet y Hoz de Jaca.',
    },

    // ── NATACIÓN ─────────────────────────────────────────────────────────────
    {
        id: 'swim-travesia-mediterraneo',
        name: 'Travesía a Nado Aguas Abiertas Costa Brava',
        organizer: 'Open Water Series',
        type: 'SWIMMING',
        date: '2027-07-18',
        location: 'Costa Brava, Girona',
        image_url: 'https://images.unsplash.com/photo-1519315901367-f34ff9154487?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://rfen.es/',
        description: 'Distancias de 1.5K, 3K y 5K en aguas abiertas con cronometraje por chip y boyas de seguridad.',
    },

    // ── COMBATE (BOXEO / MMA) ────────────────────────────────────────────────
    {
        id: 'combat-open-boxing',
        name: 'Open Interclub de Boxeo y Grappling',
        organizer: 'Federación de Boxeo & BJJ',
        type: 'COMBAT',
        date: '2027-04-04',
        location: 'Madrid y Barcelona, España',
        image_url: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?q=80&w=1200&auto=format&fit=crop',
        registration_url: 'https://www.feboxeo.es/',
        description: 'Velada y torneo amateur por categorías de peso con arbitraje oficial y reglamento federativo.',
    },
];
