'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Trophy, Dumbbell, Calendar, Globe, Heart, Zap, ChevronRight, RefreshCw, MapPin } from 'lucide-react';
import { COMPETITIONS_DATA, getCompetitionTypeLabel } from '@/app/dashboard/competitions/data';
import { cn } from '@/lib/utils';

type FeedCategory = 'all' | 'pr' | 'wod' | 'evento' | 'deporte' | 'salud';

interface FeedItem {
  id: string;
  category: Exclude<FeedCategory, 'all'>;
  badge: string;
  title: string;
  content: string;
  timestamp: string | null;
  href?: string;
  avatarUrl?: string | null;
  authorName?: string;
  meta?: string;
  sourceName?: string;
}

// ── Country detection from browser timezone ───────────────────────────────────
function detectCountryFromTZ(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzMap: Record<string, string> = {
      'America/Caracas': 'VE',
      'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Merida': 'MX',
      'America/Bogota': 'CO',
      'America/Buenos_Aires': 'AR', 'America/Argentina/Buenos_Aires': 'AR',
      'America/Lima': 'PE',
      'America/Santiago': 'CL',
      'America/Guayaquil': 'EC',
      'America/La_Paz': 'BO',
      'America/Asuncion': 'PY',
      'America/Montevideo': 'UY',
      'America/Costa_Rica': 'CR',
      'America/Panama': 'PA',
      'America/Santo_Domingo': 'DO',
      'America/Havana': 'CU',
      'Europe/Madrid': 'ES',
      'Europe/London': 'GB',
      'America/New_York': 'US', 'America/Chicago': 'US', 'America/Los_Angeles': 'US',
    };
    return tzMap[tz] ?? 'US';
  } catch {
    return 'US';
  }
}

const COUNTRY_LABELS: Record<string, string> = {
  VE: 'Venezuela', ES: 'España', MX: 'México',
  CO: 'Colombia', AR: 'Argentina', PE: 'Perú',
  CL: 'Chile', EC: 'Ecuador', US: 'Global', GB: 'Reino Unido',
};

// ── Category meta (RivalFit Editorial Monochrome — zero rainbow pills) ────────
const CATEGORY_META: Record<Exclude<FeedCategory, 'all'>, {
  label: string; icon: React.ElementType; border: string; labelColor: string; iconColor: string;
}> = {
  pr:      { label: 'PRs',     icon: Trophy,   border: 'border-l-2 border-l-brand-red', labelColor: 'text-brand-red',        iconColor: 'text-brand-red' },
  wod:     { label: 'WODs',    icon: Dumbbell, border: '',                              labelColor: 'text-foreground',       iconColor: 'text-foreground' },
  evento:  { label: 'Eventos', icon: Calendar, border: '',                              labelColor: 'text-muted-foreground', iconColor: 'text-muted-foreground' },
  deporte: { label: 'Deporte', icon: Globe,    border: '',                              labelColor: 'text-muted-foreground', iconColor: 'text-muted-foreground' },
  salud:   { label: 'Salud',   icon: Heart,    border: '',                              labelColor: 'text-muted-foreground', iconColor: 'text-muted-foreground' },
};

const FILTERS: Array<{ id: FeedCategory; label: string; icon?: React.ElementType }> = [
  { id: 'all',     label: 'Todo' },
  { id: 'pr',      label: 'PRs',     icon: Trophy },
  { id: 'wod',     label: 'WODs',    icon: Dumbbell },
  { id: 'evento',  label: 'Eventos', icon: Calendar },
  { id: 'deporte', label: 'Deporte', icon: Globe },
  { id: 'salud',   label: 'Salud',   icon: Heart },
];

function relativeTime(iso: string | null): string {
  if (!iso) return '';
  const targetMs = new Date(iso).getTime();
  const diff = Date.now() - targetMs;
  if (diff < 0) {
    return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)   return 'ahora mismo';
  if (mins < 60)  return `hace ${mins}min`;
  if (hours < 24) return `hace ${hours}h`;
  if (days < 30)  return `hace ${days}d`;
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

function buildEventItems(countryCode: string): FeedItem[] {
  const now = new Date();
  const countryKeywords: Record<string, string[]> = {
    ES: ['España', 'Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao', 'Málaga'],
    MX: ['México', 'Ciudad de México', 'CDMX', 'Guadalajara', 'Monterrey'],
    VE: ['Venezuela', 'Caracas'],
    CO: ['Colombia', 'Bogotá', 'Medellín', 'Cali'],
    AR: ['Argentina', 'Buenos Aires'],
    PE: ['Perú', 'Lima'],
    CL: ['Chile', 'Santiago'],
  };
  const keywords = countryKeywords[countryCode] ?? [];

  return COMPETITIONS_DATA
    .filter(c => {
      const d = new Date(c.date);
      if (d < now) return false;
      if (keywords.length === 0) return true;
      const loc = c.location.toLowerCase();
      return (
        keywords.some(k => loc.includes(k.toLowerCase())) ||
        loc.includes('global') ||
        loc.includes('online')
      );
    })
    .slice(0, 10)
    .map(c => {
      const daysLeft = Math.ceil((new Date(c.date).getTime() - now.getTime()) / 86_400_000);
      return {
        id: `event-${c.id}`,
        category: 'evento' as const,
        badge: 'EVENTO',
        title: c.name,
        content: `${c.location} · ${getCompetitionTypeLabel(c.type)}`,
        timestamp: c.date,
        href: '/dashboard/competitions',
        meta: daysLeft === 1 ? 'Mañana' : `En ${daysLeft} días`,
      };
    });
}

interface Props {
  initialPRs: any[];
  initialWods: any[];
}

export default function FeedClient({ initialPRs, initialWods }: Props) {
  const router = useRouter();
  const [filter, setFilter] = useState<FeedCategory>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [countryCode, setCountryCode] = useState<string>('US');
  const [dynamicItems, setDynamicItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFeed = useCallback(async (cc: string) => {
    try {
      const res = await fetch(`/api/feed?country=${cc}`);
      if (!res.ok) return;
      const data = await res.json();
      const items: FeedItem[] = (data.items ?? []).map((r: any) => ({
        id: `db-${r.id}`,
        category: (r.category === 'news' ? 'deporte' : r.category) as Exclude<FeedCategory, 'all'>,
        badge: r.category === 'deporte' || r.category === 'news' ? 'DEPORTE' : r.category === 'salud' ? 'SALUD' : 'NOTICIA',
        title: r.title,
        content: r.content ?? '',
        timestamp: r.published_at,
        href: r.source_url ?? undefined,
        sourceName: r.source_name,
        meta: r.source_name,
      }));
      setDynamicItems(items);
    } catch {}
  }, []);

  useEffect(() => {
    const cc = detectCountryFromTZ();
    setCountryCode(cc);
    setLoading(true);
    fetchFeed(cc).finally(() => setLoading(false));
  }, [fetchFeed]);

  // Auto-refresh every 5 minutes
  useEffect(() => {
    const id = setInterval(() => {
      router.refresh();
      fetchFeed(countryCode);
    }, 5 * 60_000);
    return () => clearInterval(id);
  }, [router, fetchFeed, countryCode]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchFeed(countryCode).finally(() => setRefreshing(false));
  };

  const dbWorkoutItems = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];
    for (const w of initialPRs) {
      const p: any = Array.isArray(w.profiles) ? w.profiles[0] : w.profiles;
      const name = p?.full_name || p?.username || 'Atleta';
      items.push({
        id: `pr-${w.id}`,
        category: 'pr',
        badge: 'NUEVO PR',
        title: `${name} batió su marca personal`,
        content: w.title ? `${w.title}${w.notes ? ` · ${w.notes}` : ''}` : (w.notes || 'Nueva marca personal registrada'),
        timestamp: w.created_at,
        href: p?.username ? `/dashboard/profile/${p.username}` : undefined,
        avatarUrl: p?.avatar_url,
        authorName: name,
      });
    }
    for (const w of initialWods) {
      const p: any = Array.isArray(w.profiles) ? w.profiles[0] : w.profiles;
      const name = p?.full_name || p?.username || 'Atleta';
      items.push({
        id: `wod-${w.id}`,
        category: 'wod',
        badge: 'WOD',
        title: w.title || 'Entrenamiento registrado',
        content: w.notes || `${name} completó un entrenamiento`,
        timestamp: w.created_at,
        href: p?.username ? `/dashboard/profile/${p.username}` : undefined,
        avatarUrl: p?.avatar_url,
        authorName: name,
      });
    }
    return items;
  }, [initialPRs, initialWods]);

  const allItems = useMemo<FeedItem[]>(() => {
    const eventItems = buildEventItems(countryCode);
    const result: FeedItem[] = [];
    const maxLen = Math.max(dbWorkoutItems.length, eventItems.length, dynamicItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (dbWorkoutItems[i]) result.push(dbWorkoutItems[i]);
      if (eventItems[i])     result.push(eventItems[i]);
      if (dynamicItems[i])   result.push(dynamicItems[i]);
    }
    return result;
  }, [dbWorkoutItems, dynamicItems, countryCode]);

  const filtered = filter === 'all' ? allItems : allItems.filter(i => i.category === filter);

  const counts = useMemo(() => ({
    all:     allItems.length,
    pr:      allItems.filter(i => i.category === 'pr').length,
    wod:     allItems.filter(i => i.category === 'wod').length,
    evento:  allItems.filter(i => i.category === 'evento').length,
    deporte: allItems.filter(i => i.category === 'deporte').length,
    salud:   allItems.filter(i => i.category === 'salud').length,
  }), [allItems]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-heading font-black italic uppercase tracking-tight text-foreground">
              Rival Feed
            </h1>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-red" />
              EN VIVO
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <MapPin className="w-3 h-3 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              {COUNTRY_LABELS[countryCode] ?? 'Global'} · PRs, eventos y noticias deportivas
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title="Actualizar feed"
        >
          <RefreshCw className={cn('w-4 h-4 transition-transform', refreshing && 'animate-spin')} />
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {FILTERS.map(f => {
          const count = counts[f.id] ?? 0;
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider whitespace-nowrap transition-colors shrink-0 border cursor-pointer',
                active
                  ? 'bg-brand-red text-white border-brand-red'
                  : 'bg-card text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border'
              )}
            >
              {f.icon && <f.icon className="w-3 h-3" />}
              {f.label}
              {count > 0 && (
                <span className={cn(
                  'text-[9px] font-mono px-1 py-0.5 rounded-md tabular-nums',
                  active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                )}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="bg-card border border-border border-l-4 border-l-muted rounded-2xl p-4 animate-pulse">
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-xl bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-muted rounded w-24" />
                  <div className="h-4 bg-muted rounded w-3/4" />
                  <div className="h-3 bg-muted rounded w-full" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Feed */}
      {!loading && (
        <div className="space-y-3">
          {filtered.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Zap className="w-8 h-8 mx-auto mb-3 opacity-30" />
              <p className="text-sm font-medium">Sin actividad en esta categoría</p>
            </div>
          )}

          {filtered.map(item => {
            const catMeta = CATEGORY_META[item.category];
            const isExternal = item.href?.startsWith('http');
            const CardInner = (
              <div className={cn(
                'group relative bg-card border border-border rounded-xl p-4 transition-colors hover:border-foreground/25 hover:bg-muted/20',
                catMeta.border
              )}>
                <div className="flex items-start gap-3">
                  <div className="shrink-0 mt-0.5">
                    {item.avatarUrl ? (
                      <div className="w-9 h-9 rounded-lg overflow-hidden border border-border">
                        <Image src={item.avatarUrl} alt={item.authorName || ''} width={36} height={36} className="object-cover w-full h-full" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-lg flex items-center justify-center border border-border bg-muted/40">
                        <catMeta.icon className={cn('w-4 h-4', catMeta.iconColor)} />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className={cn('text-[10px] font-mono font-bold uppercase tracking-[0.14em]', catMeta.labelColor)}>
                        {item.badge}
                      </span>
                      {(item.authorName || item.sourceName) && (
                        <>
                          <span className="text-muted-foreground/40 text-[10px]">·</span>
                          <span className="text-xs font-semibold text-foreground truncate">
                            {item.authorName || item.sourceName}
                          </span>
                        </>
                      )}
                      {item.meta && item.meta !== item.sourceName && (
                        <>
                          <span className="text-muted-foreground/40 text-[10px]">·</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{item.meta}</span>
                        </>
                      )}
                      <span className="text-[10px] font-mono text-muted-foreground ml-auto tabular-nums">{relativeTime(item.timestamp)}</span>
                    </div>
                    <p className="text-sm font-bold text-foreground leading-snug mb-1">{item.title}</p>
                    {item.content && item.content !== item.title && (
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{item.content}</p>
                    )}
                  </div>

                  {item.href && (
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                  )}
                </div>
              </div>
            );

            return item.href ? (
              <Link
                key={item.id}
                href={item.href}
                className="block"
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
              >
                {CardInner}
              </Link>
            ) : (
              <div key={item.id}>{CardInner}</div>
            );
          })}
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <p className="text-center text-[10px] font-mono text-muted-foreground pb-4">
          {filtered.length} elementos · se actualiza cada 5 minutos
        </p>
      )}
    </div>
  );
}
