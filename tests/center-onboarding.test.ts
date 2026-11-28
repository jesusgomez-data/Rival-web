import { describe, expect, it } from 'vitest';
import {
  calculateTrialDaysRemaining,
  computeCenterOnboardingStatus,
} from '@/lib/center-onboarding';

describe('center-onboarding — checklist de activación rápida en 3 pasos', () => {
  it('inicia en 0/3 (0%) para un centro recién creado sin logo, clases ni miembros', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    const trialEndsAt = new Date('2027-01-27T12:00:00Z').toISOString(); // +60 días

    const status = computeCenterOnboardingStatus({
      id: 'org-1',
      logoUrl: null,
      bio: null,
      address: null,
      totalClasses: 0,
      totalActiveMembers: 0,
      subscriptionStatus: 'trial',
      trialEndsAt,
      now,
    });

    expect(status.completedCount).toBe(0);
    expect(status.totalCount).toBe(3);
    expect(status.progressPercent).toBe(0);
    expect(status.isComplete).toBe(false);
    expect(status.trialDaysRemaining).toBe(60);
    // Verifica que el Paso 1 apunte a la nueva ruta unificada de perfil
    expect(status.steps[0].href).toBe('/dashboard/gyms/org-1/settings/profile');
  });

  it('avanza progresivamente a 33%, 67% y 100% conforme el propietario configura su box', () => {
    const step1 = computeCenterOnboardingStatus({
      id: 'org-1',
      logoUrl: 'https://cdn/logo.png',
      address: 'Calle Serrano 10',
      totalClasses: 0,
      totalActiveMembers: 0,
    });
    expect(step1.completedCount).toBe(1);
    expect(step1.progressPercent).toBe(33);
    expect(step1.isComplete).toBe(false);

    const step2 = computeCenterOnboardingStatus({
      id: 'org-1',
      logoUrl: 'https://cdn/logo.png',
      address: 'Calle Serrano 10',
      totalClasses: 3,
      totalActiveMembers: 0,
    });
    expect(step2.completedCount).toBe(2);
    expect(step2.progressPercent).toBe(67);

    const complete = computeCenterOnboardingStatus({
      id: 'org-1',
      logoUrl: 'https://cdn/logo.png',
      bio: 'El mejor box de Madrid',
      totalClasses: 3,
      totalActiveMembers: 12,
    });
    expect(complete.completedCount).toBe(3);
    expect(complete.progressPercent).toBe(100);
    expect(complete.isComplete).toBe(true);
  });

  it('adapta los pasos y enlaces cuando la cuenta es un profesional independiente', () => {
    const proStatus = computeCenterOnboardingStatus({
      id: 'pro-1',
      isProfessional: true,
      logoUrl: 'https://cdn/avatar.png',
      bio: 'Fisioterapeuta deportivo',
      totalServices: 2,
      stripeOnboardingComplete: true,
    });

    expect(proStatus.steps[0].href).toBe('/trainer/pro-1/edit');
    expect(proStatus.steps[1].href).toBe('/dashboard/gyms/pro-1/services');
    expect(proStatus.steps[2].href).toBe('/dashboard/gyms/pro-1/settings/billing');
    expect(proStatus.isComplete).toBe(true);
  });

  it('devuelve null en días de prueba cuando la suscripción ya está activa o sin fecha', () => {
    const now = new Date('2026-11-28T12:00:00Z');
    expect(calculateTrialDaysRemaining('active', '2027-01-27T12:00:00Z', now)).toBeNull();
    expect(calculateTrialDaysRemaining('trial', null, now)).toBeNull();
    // Si venció hace 5 días, se acota a 0
    expect(calculateTrialDaysRemaining('trial', '2026-11-20T12:00:00Z', now)).toBe(0);
  });
});
