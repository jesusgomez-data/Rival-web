'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Trophy, Dumbbell, Calendar, Globe, Heart, Zap, ChevronRight, RefreshCw } from 'lucide-react';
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
}

const SPORTS_ITEMS: FeedItem[] = [
  {
    id: 'news-hyrox',
    category: 'deporte',
    badge: 'DEPORTE',
    title: 'HYROX España 2026-27',
    content: 'Temporada HYROX España en marcha: Madrid, Barcelona, Valencia, Málaga y Bilbao lideran récords de participación.',
    timestamp: null,
    href: '/dashboard/competitions',
    meta: 'Multideporte',
  },
  {
    id: 'news-crossfit',
    category: 'deporte',
    badge: 'DEPORTE',
    title: 'CrossFit Open — Clasificación global',
    content: 'Tres semanas de clasificatorios globales con divisiones RX, Scaled y Masters abiertas a todos los boxes.',
    timestamp: null,
    href: '/dashboard/competitions',
    meta: 'CrossFit',
  },
  {
    id: 'news-running',
    category: 'deporte',
    badge: 'DEPORTE',
    title: 'Running Europeo bate récords',
    content: 'Valencia, Barcelona, Madrid y Sevilla baten marcas históricas de inscritos en sus maratones.',
    timestamp: null,
    href: '/dashboard/competitions',
    meta: 'Running',
  },
  {
    id: 'news-padel',
    category: 'deporte',
    badge: 'DEPORTE',
    title: 'Premier Padel · Circuito amateur activo',
    content: 'Circuitos de Triatlón 70.3, Premier Padel y ligas amateur con inscripciones abiertas esta temporada.',
    timestamp: null,
    href: '/dashboard/competitions',
    meta: 'Pádel · Triatlón',
  },
];

const HEALTH_ITEMS: FeedItem[] = [
  {
    id: 'health-sleep',
    category: 'salud',
    badge: 'SALUD',
    title: 'Sueño y rendimiento muscular',
    content: 'Dormir entre 7,5 y 9 horas reduce hasta un 40% el riesgo de lesión muscular y acelera la síntesis proteica post-entreno.',
    timestamp: null,
    href: '/dashboard/coach',
    meta: 'Recuperación',
  },
  {
    id: 'health-protein',
    category: 'salud',
    badge: 'SALUD',
    title: 'Proteína post-entreno en 30 minutos',
    content: 'Consumir 25-40g de proteína de calidad en los primeros 30 minutos después del entreno maximiza la hipertrofia y la recuperación.',
    timestamp: null,
    href: '/dashboard/coach',
    meta: 'Nutrición',
  },
  {
    id: 'health-hrv',
    category: 'salud',
    badge: 'SALUD',
    title: 'HRV: el indicador de recuperación más preciso',
    content: 'La variabilidad de la frecuencia cardíaca predice fatiga acumulada mejor que cualquier métrica subjetiva. Mídelo al despertar.',
    timestamp: null,
    href: '/dashboard/coach',
    meta: 'Monitoreo',
  },
];

function buildEventItems(): FeedItem[] {
  const now = new Date();
  return COMPETITIONS_DATA
    .filter(c => {
      const d = new Date(c.date);
      return d >= now;
    })
    .slice(0, 8)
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
        meta: daysLeft === 1 ? 'Mañana' : daysLeft <= 7 ? `En ${daysLeft} días` : `En ${daysLeft} días`,
      };
    });
}

function relativeTime(iso: string | null): string {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)   return 'ahora mismo';
  if (mins < 60)  return `hace ${mins}min`;
  if (hours < 24) return `hace ${hours}h`;
  if (days < 30)  return `hace ${days}d`;
  return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

const CATEGORY_META: Record<Exclude<FeedCategory, 'all'>, {
  label: string; icon: React.ElementType; border: string; badge: string; badgeBg: string;
}> = {
  pr:      { label: 'PRs',     icon: Trophy,   border: 'border-l-brand-red',    badge: 'text-brand-red',    badgeBg: 'bg-brand-red/10' },
  wod:     { label: 'WODs',    icon: Dumbbell, border: 'border-l-brand-orange', badge: 'text-brand-orange', badgeBg: 'bg-brand-orange/10' },
  evento:  { label: 'Eventos', icon: Calendar, border: 'border-l-violet-500',   badge: 'text-violet-400',   badgeBg: 'bg-violet-500/10' },
  deporte: { label: 'Deporte', icon: Globe,    border: 'border-l-blue-500',     badge: 'text-blue-400',     badgeBg: 'bg-blue-500/10' },
  salud:   { label: 'Salud',   icon: Heart,    border: 'border-l-emerald-500',  badge: 'text-emerald-400',  badgeBg: 'bg-emerald-500/10' },
};

const FILTERS: Array<{ id: FeedCategory; label: string; icon?: React.ElementType }> = [
  { id: 'all',     label: 'Todo' },
  { id: 'pr',      label: 'PRs',     icon: Trophy },
  { id: 'wod',     label: 'WODs',    icon: Dumbbell },
  { id: 'evento',  label: 'Eventos', icon: Calendar },
  { id: 'deporte', label: 'Deporte', icon: Globe },
  { id: 'salud',   label: 'Salud',   icon: Heart },
];

interface Props {
  initialPRs: any[];
  initialWods: any[];
}

export default function FeedClient({ initialPRs, initialWods }: Props) {
  const router = useRouter();
  const [filter, setFilter] = useState<FeedCategory>('all');
  const [refreshing, setRefreshing] = useState(false);

  // Auto-refresh every 90s
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 90_000);
    return () => clearInterval(id);
  }, [router]);

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const dbItems = useMemo<FeedItem[]>(() => {
    const items: FeedItem[] = [];
    for (const w of initialPRs) {
      const p: any = Array.isArray(w.profiles) ? w.profiles[0] : w.profiles;
      const name = p?.full_name || p?.username || 'Atleta';
      items.push({
        id: `pr-${w.id}`,
        category: 'pr',
        badge: 'NUEVO PR',
        title: `${name} batió su marca personal`,
        content: w.title ? `Ejercicio: ${w.title}${w.notes ? ` · ${w.notes}` : ''}` : (w.notes || 'Nueva marca personal registrada'),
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
    const eventItems = buildEventItems();
    const mixed: FeedItem[] = [];
    const maxLen = Math.max(dbItems.length, eventItems.length, SPORTS_ITEMS.length, HEALTH_ITEMS.length);
    for (let i = 0; i < maxLen; i++) {
      if (dbItems[i])      mixed.push(dbItems[i]);
      if (eventItems[i])   mixed.push(eventItems[i]);
      if (SPORTS_ITEMS[i]) mixed.push(SPORTS_ITEMS[i]);
      if (HEALTH_ITEMS[i]) mixed.push(HEALTH_ITEMS[i]);
    }
    return mixed;
  }, [dbItems]);

  const filtered = filter === 'all' ? allItems : allItems.filter(i => i.category === filter);

  const counts: Partial<Record<FeedCategory, number>> = useMemo(() => ({
    all: allItems.length,
    pr: allItems.filter(i => i.category === 'pr').length,
    wod: allItems.filter(i => i.category === 'wod').length,
    evento: allItems.filter(i => i.category === 'evento').length,
    deporte: allItems.filter(i => i.category === 'deporte').length,
    salud: allItems.filter(i => i.category === 'salud').length,
  }), [allItems]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <Zap className="w-5 h-5 text-brand-red" />
            <h1 className="text-2xl font-heading font-black italic uppercase tracking-wide text-foreground">
              Rival Feed
            </h1>
            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-black uppercase tracking-widest bg-brand-red text-white px-2 py-0.5 rounded-md">
              <span className="w-1 h-1 rounded-full bg-white animate-ping" />
              EN VIVO
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">PRs, eventos y noticias del mundo del rendimiento</p>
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
          const meta = f.id !== 'all' ? CATEGORY_META[f.id as Exclude<FeedCategory,'all'>] : null;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-mono font-black uppercase tracking-wider whitespace-nowrap transition-all shrink-0',
                active
                  ? 'bg-brand-red text-white shadow-[0_0_12px_rgba(239,68,68,0.35)]'
                  : 'bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted border border-border'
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

      {/* Feed */}
      <div className="space-y-3">
        {filtered.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <Zap className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">Sin actividad en esta categoría</p>
          </div>
        )}

        {filtered.map(item => {
          const catMeta = CATEGORY_META[item.category];
          const CardInner = (
            <div className={cn(
              'group relative bg-card border border-border border-l-4 rounded-2xl p-4 transition-all hover:border-border/80 hover:bg-muted/30',
              catMeta.border
            )}>
              <div className="flex items-start gap-3">
                {/* Avatar / icon */}
                <div className="shrink-0 mt-0.5">
                  {item.avatarUrl ? (
                    <div className="w-9 h-9 rounded-xl overflow-hidden border border-border">
                      <Image src={item.avatarUrl} alt={item.authorName || ''} width={36} height={36} className="object-cover w-full h-full" />
                    </div>
                  ) : (
                    <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center border border-border', catMeta.badgeBg)}>
                      <catMeta.icon className={cn('w-4 h-4', catMeta.badge)} />
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className={cn('text-[9px] font-mono font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md border', catMeta.badge, catMeta.badgeBg, `border-current/20`)}>
                      {item.badge}
                    </span>
                    {item.authorName && (
                      <span className="text-xs font-semibold text-foreground truncate">{item.authorName}</span>
                    )}
                    {item.meta && (
                      <span className="text-[10px] font-mono text-muted-foreground">{item.meta}</span>
                    )}
                    <span className="text-[10px] font-mono text-muted-foreground ml-auto">{relativeTime(item.timestamp)}</span>
                  </div>
                  <p className="text-sm font-bold text-foreground leading-snug mb-1">{item.title}</p>
                  {item.content && item.content !== item.title && (
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{item.content}</p>
                  )}
                </div>

                {/* Arrow */}
                {item.href && (
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                )}
              </div>
            </div>
          );

          return item.href ? (
            <Link key={item.id} href={item.href} className="block">
              {CardInner}
            </Link>
          ) : (
            <div key={item.id}>{CardInner}</div>
          );
        })}
      </div>

      {/* Footer */}
      {filtered.length > 0 && (
        <p className="text-center text-[10px] font-mono text-muted-foreground pb-4">
          {filtered.length} elementos · actualizado automáticamente cada 90s
        </p>
      )}
    </div>
  );
}
