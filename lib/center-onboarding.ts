export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  ctaLabel: string;
  href: string;
}

export interface CenterOnboardingInput {
  id: string;
  logoUrl?: string | null;
  bio?: string | null;
  address?: string | null;
  isProfessional?: boolean;
  totalClasses?: number;
  totalActiveMembers?: number;
  totalServices?: number;
  stripeOnboardingComplete?: boolean;
  subscriptionStatus?: string | null;
  trialEndsAt?: string | null;
  now?: Date;
}

export interface CenterOnboardingStatus {
  steps: OnboardingStep[];
  completedCount: number;
  totalCount: number;
  progressPercent: number;
  isComplete: boolean;
  trialDaysRemaining: number | null;
}

/**
 * Calcula los días restantes de prueba gratuita cuando `subscription_status === 'trial'`.
 * Devuelve `null` si el centro ya tiene suscripción activa o no tiene fecha de prueba.
 */
export function calculateTrialDaysRemaining(
  subscriptionStatus?: string | null,
  trialEndsAt?: string | null,
  now: Date = new Date()
): number | null {
  if (subscriptionStatus === 'active' || !trialEndsAt) return null;
  const endMs = new Date(trialEndsAt).getTime();
  if (Number.isNaN(endMs)) return null;
  const diffDays = Math.ceil((endMs - now.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
}

/**
 * Evalúa el progreso de activación inicial ("Time-to-Value" en 3 pasos) de un
 * centro deportivo o profesional independiente recién creado.
 */
export function computeCenterOnboardingStatus(
  input: CenterOnboardingInput
): CenterOnboardingStatus {
  const hasBranding = Boolean(
    input.logoUrl && input.logoUrl.trim().length > 0 &&
    ((input.bio && input.bio.trim().length > 0) || (input.address && input.address.trim().length > 0))
  );

  const steps: OnboardingStep[] = input.isProfessional
    ? [
        {
          id: 'branding',
          title: 'Personaliza tu perfil profesional',
          description: 'Sube tu foto/logo y añade tu bio o especialidad para generar confianza.',
          completed: hasBranding,
          ctaLabel: 'Completar perfil',
          href: `/trainer/${input.id}/edit`,
        },
        {
          id: 'first_service',
          title: 'Publica tu primer servicio o tarifa',
          description: 'Define sesiones, bonos o planes para que tus clientes puedan reservar.',
          completed: (input.totalServices ?? 0) > 0,
          ctaLabel: 'Crear servicio',
          href: `/dashboard/gyms/${input.id}/services`,
        },
        {
          id: 'payments_and_clients',
          title: 'Activa cobros o suma tu primer cliente',
          description: 'Conecta Stripe para cobrar online o comparte tu perfil público.',
          completed: Boolean(input.stripeOnboardingComplete) || (input.totalActiveMembers ?? 0) > 0,
          ctaLabel: 'Activar cobros',
          href: `/dashboard/gyms/${input.id}/settings/billing`,
        },
      ]
    : [
        {
          id: 'branding',
          title: 'Viste la identidad de tu Box',
          description: 'Añade tu logo, descripción, dirección y horarios de apertura.',
          completed: hasBranding,
          ctaLabel: 'Configurar perfil',
          href: `/dashboard/gyms/${input.id}/settings/profile`,
        },
        {
          id: 'first_class',
          title: 'Publica tu primera clase en el horario',
          description: 'Abre cupos en la agenda para habilitar reservas y Check-in QR.',
          completed: (input.totalClasses ?? 0) > 0,
          ctaLabel: 'Crear primera clase',
          href: `/dashboard/gyms/${input.id}/schedule`,
        },
        {
          id: 'invite_members',
          title: 'Suma a tus primeros atletas',
          description: 'Comparte el enlace de tu centro o regístralos para activar rankings y WODs.',
          completed: (input.totalActiveMembers ?? 0) > 0,
          ctaLabel: 'Gestionar atletas',
          href: `/dashboard/gyms/${input.id}/members`,
        },
      ];

  const completedCount = steps.filter((s) => s.completed).length;
  const totalCount = steps.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);

  return {
    steps,
    completedCount,
    totalCount,
    progressPercent,
    isComplete: completedCount === totalCount,
    trialDaysRemaining: calculateTrialDaysRemaining(
      input.subscriptionStatus,
      input.trialEndsAt,
      input.now
    ),
  };
}
