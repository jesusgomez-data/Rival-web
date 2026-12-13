import { NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// ─── RSS sources by region ────────────────────────────────────────────────────
const RSS_SOURCES = [
  // ── GLOBAL ────────────────────────────────────────────────────────────────
  {
    region: 'global',
    country_codes: [] as string[],
    category: 'deporte' as const,
    source_name: 'CrossFit',
    url: 'https://www.crossfit.com/feed',
  },
  {
    region: 'global',
    country_codes: [] as string[],
    category: 'salud' as const,
    source_name: 'PubMed Sports',
    url: 'https://pubmed.ncbi.nlm.nih.gov/rss/search/?term=exercise+performance+sports&format=rss',
  },
  // ── VENEZUELA ────────────────────────────────────────────────────────────
  {
    region: 've',
    country_codes: ['VE'],
    category: 'deporte' as const,
    source_name: 'Meridiano Venezuela',
    url: 'https://www.meridiano.com.ve/feed/',
  },
  {
    region: 've',
    country_codes: ['VE'],
    category: 'deporte' as const,
    source_name: 'Deporte Total VE',
    url: 'https://news.google.com/rss/search?q=deporte+Venezuela&hl=es-419&gl=VE&ceid=VE:es-419',
  },
  // ── ESPAÑA ───────────────────────────────────────────────────────────────
  {
    region: 'es',
    country_codes: ['ES'],
    category: 'deporte' as const,
    source_name: 'Marca',
    url: 'https://www.marca.com/rss/portada.xml',
  },
  {
    region: 'es',
    country_codes: ['ES'],
    category: 'deporte' as const,
    source_name: 'AS España',
    url: 'https://as.com/rss/tags/crossfit.xml',
  },
  // ── MÉXICO ────────────────────────────────────────────────────────────────
  {
    region: 'mx',
    country_codes: ['MX'],
    category: 'deporte' as const,
    source_name: 'Mediotiempo',
    url: 'https://news.google.com/rss/search?q=crossfit+fitness+Mexico&hl=es-419&gl=MX&ceid=MX:es-419',
  },
  // ── COLOMBIA ─────────────────────────────────────────────────────────────
  {
    region: 'co',
    country_codes: ['CO'],
    category: 'deporte' as const,
    source_name: 'El Tiempo Deportes',
    url: 'https://news.google.com/rss/search?q=crossfit+fitness+Colombia&hl=es-419&gl=CO&ceid=CO:es-419',
  },
  // ── ARGENTINA ────────────────────────────────────────────────────────────
  {
    region: 'ar',
    country_codes: ['AR'],
    category: 'deporte' as const,
    source_name: 'Olé Argentina',
    url: 'https://news.google.com/rss/search?q=crossfit+fitness+Argentina&hl=es-419&gl=AR&ceid=AR:es-419',
  },
  // ── LATAM general ────────────────────────────────────────────────────────
  {
    region: 'latam',
    country_codes: ['VE', 'MX', 'CO', 'AR', 'PE', 'CL', 'EC', 'BO', 'PY', 'UY', 'CR', 'PA', 'DO', 'CU'],
    category: 'deporte' as const,
    source_name: 'CrossFit Latinoamérica',
    url: 'https://news.google.com/rss/search?q=crossfit+LATAM+latinoamerica&hl=es-419&gl=US&ceid=US:es-419',
  },
  {
    region: 'latam',
    country_codes: ['VE', 'MX', 'CO', 'AR', 'PE', 'CL', 'EC', 'BO', 'PY', 'UY'],
    category: 'salud' as const,
    source_name: 'Salud LATAM',
    url: 'https://news.google.com/rss/search?q=fitness+nutricion+rendimiento+deportivo&hl=es-419&gl=MX&ceid=MX:es-419',
  },
];

// Static health/nutrition items to seed on first run (always global)
const STATIC_HEALTH: Array<{
  title: string; content: string; category: 'salud'; region: string; country_codes: string[];
}> = [
  {
    title: 'Sueño y rendimiento muscular',
    content: 'Dormir entre 7,5 y 9 horas reduce hasta un 40% el riesgo de lesión muscular y acelera la síntesis proteica post-entreno.',
    category: 'salud', region: 'global', country_codes: [],
  },
  {
    title: 'Proteína post-entreno en 30 minutos',
    content: 'Consumir 25-40g de proteína en los primeros 30 minutos después del entreno maximiza la hipertrofia y la recuperación.',
    category: 'salud', region: 'global', country_codes: [],
  },
  {
    title: 'HRV: el indicador de recuperación más preciso',
    content: 'La variabilidad de la frecuencia cardíaca predice fatiga acumulada mejor que cualquier métrica subjetiva. Mídelo al despertar.',
    category: 'salud', region: 'global', country_codes: [],
  },
  {
    title: 'Hidratación y rendimiento aeróbico',
    content: 'Una deshidratación del 2% del peso corporal reduce el VO₂max hasta un 10%. Bebe 500ml de agua 2h antes del entreno.',
    category: 'salud', region: 'global', country_codes: [],
  },
  {
    title: 'Foam rolling antes del WOD',
    content: 'El foam rolling dinámico (20-30s por grupo muscular) mejora el rango de movimiento un 8-15% sin reducir la fuerza máxima.',
    category: 'salud', region: 'global', country_codes: [],
  },
  {
    title: 'Creatina monohidrato: lo que dice la ciencia',
    content: 'Con más de 500 estudios respaldándola, la creatina monohidrato (3-5g/día) mejora la potencia, la fuerza y la recuperación en esfuerzos de alta intensidad.',
    category: 'salud', region: 'global', country_codes: [],
  },
];

// ─── XML / RSS parser (no dependencies) ──────────────────────────────────────
function parseRSSItems(xml: string, limit = 8): Array<{
  title: string; content: string; url: string; published_at: string;
}> {
  const items: Array<{ title: string; content: string; url: string; published_at: string }> = [];

  const getTag = (str: string, tag: string): string => {
    const re = new RegExp(`<${tag}[^>]*>(?:<\\!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i');
    return (re.exec(str)?.[1] ?? '').trim();
  };

  const itemRegex = /<item[\s>]([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const title   = getTag(block, 'title');
    const link    = getTag(block, 'link') || getTag(block, 'guid');
    const desc    = getTag(block, 'description') || getTag(block, 'summary');
    const pubDate = getTag(block, 'pubDate') || getTag(block, 'published') || new Date().toISOString();

    // Strip HTML tags from description
    const content = desc.replace(/<[^>]+>/g, '').replace(/&[a-z]+;/gi, ' ').trim().slice(0, 300);

    if (title && content) {
      items.push({ title: title.slice(0, 150), content, url: link, published_at: pubDate });
    }
  }
  return items;
}

// ─── Main cron handler ────────────────────────────────────────────────────────
export async function GET(req: Request) {
  // Vercel cron auth
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const inserted: string[] = [];
  const errors: string[] = [];

  // ── Seed static health items (idempotent via unique index) ─────────────────
  for (const item of STATIC_HEALTH) {
    const { error } = await admin.from('feed_items').upsert({
      ...item,
      source_name: 'RivalFit Health',
      source_url: null,
      published_at: new Date().toISOString(),
      expires_at: null,
    }, { onConflict: 'title,published_at', ignoreDuplicates: true });
    if (error && !error.message.includes('duplicate')) errors.push(`health: ${error.message}`);
  }

  // ── Fetch RSS sources ───────────────────────────────────────────────────────
  const fetchPromises = RSS_SOURCES.map(async (source) => {
    try {
      const res = await fetch(source.url, {
        headers: { 'User-Agent': 'RivalFit-FeedAgent/1.0' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return;

      const xml = await res.text();
      const items = parseRSSItems(xml, 6);

      for (const item of items) {
        const pubDate = new Date(item.published_at);
        const validDate = isNaN(pubDate.getTime()) ? new Date() : pubDate;

        // Only keep items from last 7 days
        const ageMs = Date.now() - validDate.getTime();
        if (ageMs > 7 * 24 * 60 * 60 * 1000) continue;

        const { error } = await admin.from('feed_items').upsert({
          category: source.category,
          title: item.title,
          content: item.content,
          source_url: item.url || null,
          country_codes: source.country_codes,
          region: source.region,
          source_name: source.source_name,
          published_at: validDate.toISOString(),
          expires_at: new Date(validDate.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(), // expires 10d
        }, { onConflict: 'title,published_at', ignoreDuplicates: true });

        if (!error) inserted.push(item.title.slice(0, 40));
        else if (!error.message.includes('duplicate')) errors.push(error.message.slice(0, 60));
      }
    } catch (err: any) {
      errors.push(`${source.source_name}: ${err.message?.slice(0, 60) ?? 'timeout'}`);
    }
  });

  await Promise.all(fetchPromises);

  // ── Clean up expired items ──────────────────────────────────────────────────
  await admin.from('feed_items')
    .delete()
    .lt('expires_at', new Date().toISOString())
    .not('expires_at', 'is', null);

  return NextResponse.json({
    ok: true,
    inserted: inserted.length,
    errors: errors.length,
    details: { inserted, errors },
    ts: new Date().toISOString(),
  });
}
