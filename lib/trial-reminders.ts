import type { CenterPlanId } from './plan-permissions';
import { CENTER_PLANS } from './pricing';

export type TrialMilestone = '14d' | '5d' | '1d';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toUtcDayEpoch(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Clasifica si hoy corresponde enviar un recordatorio de conversión del Trial
 * de 2 meses de un centro (`14 días`, `5 días` o `1 día` antes de vencer).
 * Ignora organizaciones que ya tienen `subscription_status === 'active'`.
 */
export function classifyTrialMilestone(
  trialEndsAt?: string | null,
  subscriptionStatus?: string | null,
  now: Date = new Date()
): TrialMilestone | null {
  if (!trialEndsAt || subscriptionStatus === 'active') return null;
  const endDate = new Date(trialEndsAt);
  if (Number.isNaN(endDate.getTime())) return null;

  const diffDays = Math.round((toUtcDayEpoch(endDate) - toUtcDayEpoch(now)) / MS_PER_DAY);
  if (diffDays === 14) return '14d';
  if (diffDays === 5) return '5d';
  if (diffDays === 1) return '1d';
  return null;
}

/**
 * Sugiere el plan ideal según el volumen actual de atletas activos del centro.
 */
export function recommendPlanForCenter(activeMembers: number): Exclude<CenterPlanId, 'free'> {
  if (activeMembers > CENTER_PLANS.pro.memberLimit) return 'elite';
  if (activeMembers > CENTER_PLANS.starter.memberLimit) return 'pro';
  return 'starter';
}

export interface TrialReminderCopyInput {
  milestone: TrialMilestone;
  centerName: string;
  ownerName?: string | null;
  activeMembers: number;
  totalClasses: number;
  billingUrl: string;
}

export interface TrialReminderCopy {
  subject: string;
  notificationTitle: string;
  notificationBody: string;
  recommendedPlan: Exclude<CenterPlanId, 'free'>;
  html: string;
}

/**
 * Construye el asunto, texto de notificación push/in-app y HTML del correo
 * personalizado con la tracción real acumulada por el centro durante su prueba.
 */
export function buildTrialReminderCopy(input: TrialReminderCopyInput): TrialReminderCopy {
  const recommendedPlan = recommendPlanForCenter(input.activeMembers);
  const planInfo = CENTER_PLANS[recommendedPlan];
  const greetingName = (input.ownerName || 'Equipo').trim();

  const daysMap: Record<TrialMilestone, { daysLabel: string; urgencyBadge: string }> = {
    '14d': {
      daysLabel: '14 días',
      urgencyBadge: 'Quedan 2 semanas de tu Prueba Pro',
    },
    '5d': {
      daysLabel: '5 días',
      urgencyBadge: 'Tu Prueba Pro vence en 5 días',
    },
    '1d': {
      daysLabel: 'mañana',
      urgencyBadge: 'Últimas 24 horas de tu Prueba Pro',
    },
  };

  const { daysLabel, urgencyBadge } = daysMap[input.milestone];

  const subject =
    input.milestone === '1d'
      ? `⏰ Último día de prueba gratuita para ${input.centerName} — activa tu plan`
      : `⚡ ${urgencyBadge} en ${input.centerName}`;

  const notificationTitle =
    input.milestone === '1d'
      ? 'Tu prueba gratuita termina mañana'
      : `Tu prueba Pro termina en ${daysLabel}`;

  const notificationBody = `Llevas ${input.activeMembers} atletas activos y ${input.totalClasses} clases creadas en ${input.centerName}. Elige tu plan (desde $${planInfo.monthlyUSD}/mes) para no interrumpir el servicio.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #111; background-color: #f9f9f9; border: 1px solid #eee; border-radius: 16px;">
      <div style="text-align: center; background-color: #0a0a0a; padding: 28px; border-radius: 12px 12px 0 0;">
        <div style="display: inline-block; background-color: rgba(225,29,72,0.18); color: #fb7185; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; padding: 6px 14px; border-radius: 999px; margin-bottom: 12px;">
          ${urgencyBadge}
        </div>
        <div style="color: #ffffff; font-size: 22px; font-weight: 900; font-style: italic; text-transform: uppercase;">
          ${input.centerName}
        </div>
      </div>

      <div style="padding: 28px; background-color: #ffffff; border-radius: 0 0 12px 12px;">
        <p style="font-size: 16px; font-weight: 700; margin: 0 0 14px;">¡Hola ${greetingName}!</p>
        <p style="font-size: 15px; line-height: 1.6; color: #333; margin: 0 0 20px;">
          Tu periodo de prueba gratuita de 2 meses en <strong>Rival Fit</strong> finaliza <strong>${input.milestone === '1d' ? 'mañana' : `en ${daysLabel}`}</strong>.
          Aquí tienes un resumen de lo que ya habéis construido en vuestro centro:
        </p>

        <div style="display: flex; gap: 12px; margin-bottom: 24px;">
          <div style="flex: 1; background: #fef2f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 14px; text-align: center;">
            <div style="font-size: 26px; font-weight: 900; color: #e11d48;">${input.activeMembers}</div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #666;">Atletas Activos</div>
          </div>
          <div style="flex: 1; background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 12px; padding: 14px; text-align: center;">
            <div style="font-size: 26px; font-weight: 900; color: #18181b;">${input.totalClasses}</div>
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #666;">Clases en Agenda</div>
          </div>
        </div>

        <div style="background: #fafafa; border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
          <div style="font-size: 12px; font-weight: 800; text-transform: uppercase; color: #e11d48; margin-bottom: 4px;">
            Plan recomendado para vuestro volumen: ${planInfo.name} ($${planInfo.monthlyUSD}/mes)
          </div>
          <div style="font-size: 13px; color: #555; line-height: 1.5;">
            Actívalo en menos de 1 minuto para mantener horarios, reservas, cobros y historial de tus atletas sin interrupciones.
          </div>
        </div>

        <div style="text-align: center; margin: 28px 0;">
          <a href="${input.billingUrl}" style="background-color: #e11d48; color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 999px; font-weight: 900; font-style: italic; text-transform: uppercase; display: inline-block;">
            Elegir mi Plan y Continuar →
          </a>
        </div>

        <p style="font-size: 12px; color: #888; text-align: center; margin: 20px 0 0;">
          ¿Tienes dudas o necesitas ayuda migrando socios? Responde a este correo o escríbenos a sales@rivalfit.app.
        </p>
      </div>
    </div>
  `;

  return {
    subject,
    notificationTitle,
    notificationBody,
    recommendedPlan,
    html,
  };
}
