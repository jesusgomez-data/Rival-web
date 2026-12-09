'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Copy,
  Check,
  Tv,
  ScanLine,
  X,
  ArrowRight,
  ExternalLink,
  Palette,
  CalendarPlus,
  Users,
  Briefcase,
  CreditCard,
  Flame,
} from 'lucide-react';
import clsx from 'clsx';
import {
  computeCenterOnboardingStatus,
  type CenterOnboardingInput,
} from '@/lib/center-onboarding';

interface Props extends Omit<CenterOnboardingInput, 'now'> {
  centerName?: string;
}

const STEP_ICONS_GYM = [Palette, CalendarPlus, Users];
const STEP_ICONS_PRO = [Palette, Briefcase, CreditCard];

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

  if (dismissed === null || dismissed || status.isComplete) return null;

  const handleDismiss = () => {
    try { localStorage.setItem(storageKey, '1'); } catch { /* ignore */ }
    setDismissed(true);
  };

  const handleCopyInviteLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://rivalfit.app';
    const publicPath = props.isProfessional ? `/trainer/${props.id}` : `/gym/${props.id}`;
    try {
      await navigator.clipboard.writeText(`${origin}${publicPath}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* ignore */ }
  };

  const stepIcons = props.isProfessional ? STEP_ICONS_PRO : STEP_ICONS_GYM;

  // Index of the first incomplete step (the "active" one)
  const activeIndex = status.steps.findIndex(s => !s.completed);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/8 bg-card shadow-2xl">

      {/* ── Accent strip top ── */}
      <div className="h-[3px] w-full bg-gradient-to-r from-brand-red via-orange-500 to-brand-red/0" />

      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-6 px-6 pt-6 pb-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-red px-3 py-0.5 text-[10px] font-black uppercase tracking-widest text-white shadow-sm">
              Activación
            </span>
            {status.trialDaysRemaining !== null && status.trialDaysRemaining > 0 && (
              <span className="inline-flex items-center overflow-hidden rounded-full border border-amber-500/20 text-[10px] font-black uppercase tracking-wider">
                <span className="flex items-center gap-1 bg-amber-500/15 px-2.5 py-0.5 text-amber-400">
                  <Flame className="w-2.5 h-2.5" />
                  Prueba Pro
                </span>
                <span className="bg-amber-500 px-2.5 py-0.5 text-black tabular-nums">
                  {status.trialDaysRemaining}d
                </span>
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-heading font-black italic uppercase tracking-tight text-foreground leading-none">
            Pon{' '}
            <span className="text-brand-red">
              {props.centerName ? `"${props.centerName}"` : 'tu centro'}
            </span>{' '}
            en marcha
          </h2>
          <p className="text-xs text-muted-foreground max-w-lg">
            {status.completedCount} de {status.totalCount} pasos completados — sigue la guía para activar reservas, proyectar WODs y rankear a tu comunidad.
          </p>
        </div>

        {/* Step counter + dismiss */}
        <div className="flex items-center gap-4 shrink-0 pt-1">
          <div className="flex items-center gap-1.5">
            {status.steps.map((step, i) => (
              <div
                key={step.id}
                className={clsx(
                  'rounded-full transition-all duration-300',
                  step.completed
                    ? 'w-6 h-6 bg-green-500 flex items-center justify-center'
                    : i === activeIndex
                    ? 'w-6 h-6 ring-2 ring-brand-red bg-brand-red/15 flex items-center justify-center'
                    : 'w-2 h-2 bg-white/15'
                )}
              >
                {step.completed && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                {!step.completed && i === activeIndex && (
                  <span className="text-[9px] font-black text-brand-red">{i + 1}</span>
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            title="Ocultar guía de inicio"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Steps ── */}
      <div className="px-6 pb-5 space-y-2">
        {status.steps.map((step, index) => {
          const StepIcon = stepIcons[index];
          const isActive = index === activeIndex;
          const isFuture = !step.completed && index > activeIndex;

          return (
            <div
              key={step.id}
              className={clsx(
                'relative flex items-center gap-5 rounded-2xl border px-5 py-4 transition-all duration-200',
                step.completed
                  ? 'bg-green-500/5 border-green-500/15'
                  : isActive
                  ? 'bg-gradient-to-r from-brand-red/8 to-transparent border-brand-red/30 shadow-sm'
                  : 'bg-white/[0.02] border-white/6 opacity-50'
              )}
            >
              {/* Big decorative number */}
              <div className="shrink-0 w-14 text-center select-none">
                <span
                  className={clsx(
                    'block font-heading font-black italic leading-none',
                    step.completed ? 'text-5xl text-green-500/20' : isActive ? 'text-5xl text-brand-red/20' : 'text-5xl text-white/8'
                  )}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>

              {/* Icon */}
              <div
                className={clsx(
                  'shrink-0 flex items-center justify-center w-10 h-10 rounded-xl',
                  step.completed
                    ? 'bg-green-500/15 text-green-500'
                    : isActive
                    ? 'bg-brand-red/15 text-brand-red'
                    : 'bg-white/5 text-muted-foreground'
                )}
              >
                {step.completed ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <StepIcon className="w-5 h-5" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <h3
                  className={clsx(
                    'text-sm font-black uppercase italic leading-tight',
                    step.completed ? 'text-green-400' : isActive ? 'text-foreground' : 'text-foreground/50'
                  )}
                >
                  {step.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed line-clamp-1">
                  {step.description}
                </p>
              </div>

              {/* CTA */}
              {!isFuture && (
                <Link
                  href={step.href}
                  className={clsx(
                    'shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[11px] font-black uppercase tracking-wider transition-all',
                    step.completed
                      ? 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                      : 'bg-brand-red text-white hover:bg-red-600 shadow-md shadow-brand-red/25'
                  )}
                >
                  {step.completed ? 'Ver' : step.ctaLabel}
                  <ArrowRight className="w-3 h-3" />
                </Link>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Bottom action bar ── */}
      <div className="px-6 pb-6 pt-1 flex flex-wrap items-center justify-between gap-3 border-t border-white/5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="inline-flex items-center gap-2 rounded-xl bg-white/5 hover:bg-white/8 border border-white/8 px-3.5 py-2 text-[11px] font-bold text-foreground transition-all"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-green-500" />
                <span className="text-green-400">¡Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                <span>Copiar enlace de invitación</span>
              </>
            )}
          </button>

          <Link
            href={props.isProfessional ? `/trainer/${props.id}` : `/gym/${props.id}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/8 border border-white/8 px-3.5 py-2 text-[11px] font-bold text-muted-foreground hover:text-foreground transition-all"
          >
            Ver página pública <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {!props.isProfessional && (
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/gyms/${props.id}/checkin`}
              className="group flex items-center gap-3 rounded-xl bg-white/[0.03] hover:bg-brand-red/10 border border-white/8 hover:border-brand-red/30 px-4 py-2.5 transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-brand-red/15 group-hover:bg-brand-red/25 flex items-center justify-center transition-colors shrink-0">
                <ScanLine className="w-4 h-4 text-brand-red" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground leading-none">Check-in QR</p>
                <p className="text-[9px] text-muted-foreground font-medium mt-0.5 leading-none">Cartel de acceso</p>
              </div>
            </Link>
            <Link
              href={`/dashboard/gyms/${props.id}/tv`}
              className="group flex items-center gap-3 rounded-xl bg-white/[0.03] hover:bg-purple-500/10 border border-white/8 hover:border-purple-500/30 px-4 py-2.5 transition-all"
            >
              <div className="w-8 h-8 rounded-lg bg-purple-500/15 group-hover:bg-purple-500/25 flex items-center justify-center transition-colors shrink-0 relative">
                <Tv className="w-4 h-4 text-purple-400" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-purple-500 rounded-full animate-pulse" />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-foreground leading-none">Box TV Arena</p>
                <p className="text-[9px] text-muted-foreground font-medium mt-0.5 leading-none">Pantalla en sala</p>
              </div>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
