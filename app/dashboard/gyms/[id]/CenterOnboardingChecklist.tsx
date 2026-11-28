'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Tv,
  ScanLine,
  Sparkles,
  X,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import clsx from 'clsx';
import {
  computeCenterOnboardingStatus,
  type CenterOnboardingInput,
} from '@/lib/center-onboarding';

interface Props extends Omit<CenterOnboardingInput, 'now'> {
  centerName?: string;
}

export default function CenterOnboardingChecklist(props: Props) {
  const storageKey = `rival_onboarding_dismissed_${props.id}`;
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(storageKey) === '1');
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  const status = computeCenterOnboardingStatus(props);

  // Ocultar si el usuario ya completó los 3 pasos o descartó el asistente manualmente
  if (dismissed === null || dismissed || status.isComplete) {
    return null;
  }

  const handleDismiss = () => {
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      // ignore storage quota errors
    }
    setDismissed(true);
  };

  const handleCopyInviteLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://rivalfit.app';
    const publicPath = props.isProfessional ? `/trainer/${props.id}` : `/gym/${props.id}`;
    try {
      await navigator.clipboard.writeText(`${origin}${publicPath}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback silencioso
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl border border-brand-red/30 bg-gradient-to-br from-brand-red/10 via-card to-card p-5 sm:p-7 shadow-xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border/60">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-red/15 border border-brand-red/30 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-brand-red">
              <Sparkles className="w-3 h-3" /> Guía de Activación Rápida
            </span>
            {status.trialDaysRemaining !== null && status.trialDaysRemaining > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 border border-amber-500/25 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-400">
                🎁 Prueba Pro Activa · {status.trialDaysRemaining} días restantes
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-xl font-heading font-black italic uppercase tracking-tight text-foreground">
            Pon {props.centerName ? `"${props.centerName}"` : 'tu centro'} en marcha en 3 minutos
          </h2>
          <p className="text-xs text-muted-foreground max-w-2xl">
            Completa estos 3 pasos esenciales para empezar a recibir reservas, proyectar entrenos en sala y activar el ranking de tu comunidad.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="min-w-[140px]">
            <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest mb-1.5">
              <span className="text-muted-foreground">Progreso</span>
              <span className="text-brand-red">
                {status.completedCount}/{status.totalCount} ({status.progressPercent}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-brand-red transition-all duration-500 rounded-full"
                style={{ width: `${Math.max(8, status.progressPercent)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            title="Ocultar guía de inicio"
            className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3 Steps Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
        {status.steps.map((step, index) => (
          <div
            key={step.id}
            className={clsx(
              'rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-all',
              step.completed
                ? 'bg-green-500/5 border-green-500/25'
                : 'bg-background/60 border-border hover:border-brand-red/40'
            )}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-muted-foreground">
                  Paso 0{index + 1}
                </span>
                {step.completed ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-green-500">
                    <CheckCircle2 className="w-4 h-4" /> Completado
                  </span>
                ) : (
                  <Circle className="w-4 h-4 text-muted-foreground/40" />
                )}
              </div>
              <h3 className="text-sm font-bold text-foreground leading-snug">{step.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{step.description}</p>
            </div>

            <Link
              href={step.href}
              className={clsx(
                'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[11px] font-black uppercase tracking-wider transition-all',
                step.completed
                  ? 'bg-muted/60 text-muted-foreground hover:text-foreground'
                  : 'bg-brand-red text-white hover:bg-red-600 shadow-sm'
              )}
            >
              {step.completed ? 'Revisar' : step.ctaLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ))}
      </div>

      {/* Quick Value Bar: Share Link + Box TV + QR Check-in */}
      <div className="mt-5 pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="inline-flex items-center gap-2 rounded-xl bg-muted hover:bg-muted/80 border border-border px-3.5 py-2 text-[11px] font-bold text-foreground transition-all"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-500" />
                <span className="text-green-500">¡Enlace público copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-brand-red" />
                <span>Copiar enlace de invitación</span>
              </>
            )}
          </button>

          <Link
            href={props.isProfessional ? `/trainer/${props.id}` : `/gym/${props.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl bg-muted/50 hover:bg-muted border border-border px-3.5 py-2 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-all"
          >
            Ver página pública <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {!props.isProfessional && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/gyms/${props.id}/checkin`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-red/10 hover:bg-brand-red/20 border border-brand-red/25 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-brand-red transition-all"
            >
              <ScanLine className="w-3.5 h-3.5" /> Cartel Check-in QR
            </Link>
            <Link
              href={`/dashboard/gyms/${props.id}/tv`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/25 px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-purple-400 transition-all"
            >
              <Tv className="w-3.5 h-3.5" /> Abrir Box TV Arena
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
