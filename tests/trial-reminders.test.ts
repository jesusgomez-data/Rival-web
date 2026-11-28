import { describe, expect, it } from 'vitest';
import {
  buildTrialReminderCopy,
  classifyTrialMilestone,
  recommendPlanForCenter,
} from '@/lib/trial-reminders';

describe('trial-reminders — automatización de conversión de los 2 meses gratis', () => {
  const now = new Date('2026-11-28T09:00:00Z');

  it('detecta con exactitud los hitos de 14 días, 5 días y 1 día antes del vencimiento', () => {
    expect(classifyTrialMilestone('2026-12-12T15:30:00Z', 'trial', now)).toBe('14d');
    expect(classifyTrialMilestone('2026-12-03T18:00:00Z', 'trial', now)).toBe('5d');
    expect(classifyTrialMilestone('2026-11-29T10:00:00Z', 'trial', now)).toBe('1d');

    // Días intermedios o pasados no disparan envíos repetidos
    expect(classifyTrialMilestone('2026-12-11T10:00:00Z', 'trial', now)).toBeNull();
    expect(classifyTrialMilestone('2026-11-28T20:00:00Z', 'trial', now)).toBeNull();
    expect(classifyTrialMilestone('2026-11-20T10:00:00Z', 'trial', now)).toBeNull();
  });

  it('ignora siempre centros que ya tienen suscripción pagada activa', () => {
    expect(classifyTrialMilestone('2026-11-29T10:00:00Z', 'active', now)).toBeNull();
    expect(classifyTrialMilestone(null, 'trial', now)).toBeNull();
  });

  it('recomienda automáticamente el plan adecuado según el volumen real de socios', () => {
    expect(recommendPlanForCenter(0)).toBe('starter');
    expect(recommendPlanForCenter(80)).toBe('starter');
    expect(recommendPlanForCenter(81)).toBe('pro');
    expect(recommendPlanForCenter(200)).toBe('pro');
    expect(recommendPlanForCenter(201)).toBe('elite');
  });

  it('genera notificaciones y correo HTML con métricas reales y enlace directo a facturación', () => {
    const copy = buildTrialReminderCopy({
      milestone: '5d',
      centerName: 'Rival Box Madrid',
      ownerName: 'Jesús',
      activeMembers: 115,
      totalClasses: 28,
      billingUrl: 'https://rivalfit.app/dashboard/gyms/org-1/settings/billing',
    });

    expect(copy.recommendedPlan).toBe('pro');
    expect(copy.subject).toContain('Rival Box Madrid');
    expect(copy.notificationBody).toContain('115 atletas activos');
    expect(copy.notificationBody).toContain('$59/mes');
    expect(copy.html).toContain('https://rivalfit.app/dashboard/gyms/org-1/settings/billing');
    expect(copy.html).toContain('¡Hola Jesús!');
  });
});
