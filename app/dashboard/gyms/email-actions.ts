'use server'

import { Resend } from 'resend';
let resend: any = null;
try {
    if (process.env.RESEND_API_KEY) {
        resend = new Resend(process.env.RESEND_API_KEY);
    }
} catch (err) {
    console.error("Error initializing Resend client:", err);
}

export async function sendRegistrationEmail(email: string, athleteName: string, gymName: string) {
    if (!resend) {
        console.warn("⚠️ Resend client not initialized. Check RESEND_API_KEY.");
        return { error: "Configuración de correo pendiente (RESEND_API_KEY)." };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: 'Rival Fit <notifications@rivalfit.app>',
            to: [email],
            subject: `${gymName} te invita a unirte a Rival Fit`,
            html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invitación Rival Fit</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- HEADER -->
        <tr><td style="background-color:#08090d;border-radius:16px 16px 0 0;padding:40px 48px 32px;text-align:center;">
          <div style="display:inline-block;background-color:#E11D48;border-radius:12px;padding:10px 20px;margin-bottom:24px;">
            <span style="color:#ffffff;font-size:18px;font-weight:900;font-style:italic;letter-spacing:-0.5px;text-transform:uppercase;">RIVAL FIT</span>
          </div>
          <div style="width:40px;height:3px;background-color:#E11D48;margin:0 auto 20px;border-radius:2px;"></div>
          <p style="color:#9ca3af;font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;margin:0;">Invitación exclusiva de</p>
          <h2 style="color:#ffffff;font-size:22px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-0.5px;margin:8px 0 0;">${gymName}</h2>
        </td></tr>

        <!-- HERO BAND -->
        <tr><td style="background-color:#E11D48;padding:18px 48px;">
          <p style="margin:0;color:#ffffff;font-size:13px;font-weight:800;letter-spacing:4px;text-transform:uppercase;text-align:center;">Te han añadido al equipo</p>
        </td></tr>

        <!-- BODY -->
        <tr><td style="background-color:#ffffff;padding:48px;">
          <h1 style="margin:0 0 8px;font-size:32px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-1px;color:#08090d;">¡HOLA,<br>${athleteName.toUpperCase()}!</h1>
          <div style="width:48px;height:4px;background-color:#E11D48;border-radius:2px;margin:16px 0 28px;"></div>

          <p style="margin:0 0 20px;font-size:16px;line-height:1.7;color:#374151;">
            <strong>${gymName}</strong> te ha registrado en <strong>Rival Fit</strong> — la plataforma de gestión deportiva para reservar clases, seguir tus entrenamientos y conectar con tu comunidad.
          </p>

          <p style="margin:0 0 32px;font-size:16px;line-height:1.7;color:#374151;">
            Crea tu cuenta gratuita para activar tu acceso completo.
          </p>

          <!-- CTA BUTTON -->
          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0 36px;">
            <a href="https://rivalfit.app/signup" style="display:inline-block;background-color:#E11D48;color:#ffffff;text-decoration:none;padding:18px 48px;border-radius:50px;font-size:14px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;">Crear mi cuenta →</a>
          </td></tr></table>

          <!-- FEATURES -->
          <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f3f4f6;padding-top:28px;margin-top:4px;">
            <tr>
              <td width="33%" style="padding:0 8px 0 0;vertical-align:top;text-align:center;">
                <div style="background-color:#fef2f2;border-radius:10px;padding:16px 12px;">
                  <p style="margin:0 0 6px;font-size:20px;">📅</p>
                  <p style="margin:0;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#E11D48;">Reserva clases</p>
                </div>
              </td>
              <td width="33%" style="padding:0 4px;vertical-align:top;text-align:center;">
                <div style="background-color:#fef2f2;border-radius:10px;padding:16px 12px;">
                  <p style="margin:0 0 6px;font-size:20px;">🏋️</p>
                  <p style="margin:0;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#E11D48;">Sigue tu progreso</p>
                </div>
              </td>
              <td width="33%" style="padding:0 0 0 8px;vertical-align:top;text-align:center;">
                <div style="background-color:#fef2f2;border-radius:10px;padding:16px 12px;">
                  <p style="margin:0 0 6px;font-size:20px;">🤝</p>
                  <p style="margin:0;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#E11D48;">Comunidad</p>
                </div>
              </td>
            </tr>
          </table>

          <p style="margin:28px 0 0;font-size:13px;color:#9ca3af;text-align:center;">
            ¿El botón no funciona? <a href="https://rivalfit.app/signup" style="color:#E11D48;text-decoration:none;font-weight:700;">rivalfit.app/signup</a>
          </p>
        </td></tr>

        <!-- FOOTER -->
        <tr><td style="background-color:#08090d;border-radius:0 0 16px 16px;padding:28px 48px;text-align:center;">
          <p style="margin:0 0 8px;color:#ffffff;font-size:13px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;">RIVAL FIT</p>
          <p style="margin:0;color:#6b7280;font-size:11px;line-height:1.6;">Plataforma deportiva potenciada por IA<br>© 2026 Rival Fit. Todos los derechos reservados.</p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
        });

        if (error) {
            console.error("Resend Error:", error);
            return { error: error.message };
        }

        return { success: true, data };
    } catch (err: any) {
        console.error("Send Email Error:", err);
        return { error: err.message || "Error al enviar el correo" };
    }
}

export async function sendPaymentRequestEmail(email: string, athleteName: string, gymName: string, planName: string, paymentLink: string, gymLogoUrl?: string | null) {
    if (!resend) {
        console.warn("⚠️ Resend client not initialized. Check RESEND_API_KEY.");
        return { error: "Configuración de correo pendiente (RESEND_API_KEY)." };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: 'Rival Fit <notifications@rivalfit.app>',
            to: [email],
            subject: `Solicitud de Pago - ${gymName}`,
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #111; background-color: #f9f9f9; border: 1px solid #eee; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 30px; background-color: #000; padding: 30px; border-radius: 12px 12px 0 0;">
                        ${gymLogoUrl ? `
                            <img src="${gymLogoUrl}" alt="${gymName}" style="max-width: 150px; max-height: 80px; margin-bottom: 10px; border-radius: 8px;" />
                        ` : `
                            <img src="https://rivalfit.app/logo.png" alt="Rival Fit" style="width: 80px;" />
                        `}
                        <div style="color: #fff; font-size: 14px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; margin-top: 10px;">${gymName}</div>
                    </div>
                    
                    <div style="padding: 20px; background-color: #fff; border-radius: 0 0 12px 12px;">
                        <h1 style="font-size: 24px; font-weight: bold; font-style: italic; color: #E11D48; margin-bottom: 20px; text-transform: uppercase;">¡HOLA ${athleteName.toUpperCase()}!</h1>
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                            Tu centro deportivo, <strong>${gymName}</strong>, ha solicitado el pago de tu membresía: <strong>${planName}</strong>.
                        </p>
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                            Puedes completar el proceso de pago de forma segura haciendo clic en el siguiente enlace:
                        </p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="${paymentLink}" style="background-color: #E11D48; color: white; padding: 15px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; font-style: italic; text-transform: uppercase; display: inline-block;">Completar Pago</a>
                        </div>
                        <p style="font-size: 14px; color: #666; margin-top: 30px; text-align: center;">
                            Si el botón no funciona, copia y pega este enlace: <br/>
                            <a href="${paymentLink}" style="color: #E11D48; word-break: break-all;">${paymentLink}</a>
                        </p>
                    </div>
                    
                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
                    <p style="font-size: 12px; color: #999; text-align: center;">
                        Rival Fit - Potenciado por IA. <br/>
                        © 2026 Rival Fit. Todos los derechos reservados.
                    </p>
                </div>
            `,
        });

        if (error) {
            console.error("Resend Payment Error:", error);
            return { error: error.message };
        }

        return { success: true, data };
    } catch (err: any) {
        console.error("Send Payment Email Error:", err);
        return { error: err.message || "Error al enviar el correo de pago" };
    }
}

export async function sendWelcomeEmail(email: string, athleteName: string, gymName: string, planName: string, gymLogoUrl?: string | null) {
    if (!resend) {
        console.warn("⚠️ Resend client not initialized. Check RESEND_API_KEY.");
        return { error: "Configuración de correo pendiente (RESEND_API_KEY)." };
    }

    try {
        const { data, error } = await resend.emails.send({
            from: 'Rival Fit <notifications@rivalfit.app>',
            to: [email],
            subject: `¡Bienvenido a ${gymName}!`,
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; color: #111; background-color: #f9f9f9; border: 1px solid #eee; border-radius: 12px;">
                    <div style="text-align: center; margin-bottom: 30px; background-color: #000; padding: 30px; border-radius: 12px 12px 0 0;">
                        ${gymLogoUrl ? `
                            <img src="${gymLogoUrl}" alt="${gymName}" style="max-width: 150px; max-height: 80px; margin-bottom: 10px; border-radius: 8px;" />
                        ` : `
                            <img src="https://rivalfit.app/logo.png" alt="Rival Fit" style="width: 80px;" />
                        `}
                        <div style="color: #fff; font-size: 14px; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; margin-top: 10px;">${gymName}</div>
                    </div>
                    
                    <div style="padding: 20px; background-color: #fff; border-radius: 0 0 12px 12px;">
                        <h1 style="font-size: 24px; font-weight: bold; font-style: italic; color: #E11D48; margin-bottom: 20px; text-transform: uppercase;">¡MEMBRESÍA ACTIVA!</h1>
                        <p style="font-size: 18px; font-weight: bold; margin-bottom: 20px;">¡Hola ${athleteName}!</p>
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                            ¡Es oficial! Tu suscripción al plan <strong>${planName}</strong> en <strong>${gymName}</strong> ha sido activada con éxito.
                        </p>
                        <p style="font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                            Ya puedes disfrutar de todos tus beneficios: reserva de clases, seguimiento de entrenamientos y acceso completo a la comunidad de tu centro.
                        </p>
                        <div style="text-align: center; margin: 30px 0;">
                            <a href="https://rivalfit.app/dashboard" style="background-color: #E11D48; color: white; padding: 15px 30px; text-decoration: none; border-radius: 50px; font-weight: bold; font-style: italic; text-transform: uppercase; display: inline-block;">Entrar al Panel</a>
                        </div>
                        <p style="font-size: 16px; line-height: 1.6; margin-top: 30px; text-align: center; font-style: italic;">
                            "Tu única competencia es tu yo de ayer. Hoy le has ganado."
                        </p>
                    </div>
                    
                    <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
                    <p style="font-size: 12px; color: #999; text-align: center;">
                        Rival Fit - Potenciado por IA. <br/>
                        © 2026 Rival Fit. Todos los derechos reservados.
                    </p>
                </div>
            `,
        });

        if (error) {
            console.error("Resend Welcome Error:", error);
            return { error: error.message };
        }

        return { success: true, data };
    } catch (err: any) {
        console.error("Send Welcome Email Error:", err);
        return { error: err.message || "Error al enviar el correo de bienvenida" };
    }
}

export async function sendGymOwnerWelcomeEmail(
    email: string,
    ownerName: string,
    gymName: string,
    gymId: string,
    isProfessional = false,
) {
    if (!resend) {
        console.warn("⚠️ Resend client not initialized. Check RESEND_API_KEY.");
        return { error: "Configuración de correo pendiente (RESEND_API_KEY)." };
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app';
    const dashboardUrl = `${appUrl}/dashboard/gyms/${gymId}`;
    const publicUrl = isProfessional ? `${appUrl}/trainer/${gymId}` : `${appUrl}/gym/${gymId}`;
    const profileUrl = isProfessional
        ? `${appUrl}/trainer/${gymId}/edit`
        : `${appUrl}/dashboard/gyms/${gymId}/settings/profile`;
    const scheduleOrServicesUrl = isProfessional
        ? `${appUrl}/dashboard/gyms/${gymId}/services`
        : `${appUrl}/dashboard/gyms/${gymId}/schedule`;
    const membersUrl = `${appUrl}/dashboard/gyms/${gymId}/members`;

    const steps = isProfessional
        ? [
            { emoji: '🎨', title: 'Personaliza tu perfil', desc: 'Sube tu foto y añade tu bio para generar confianza.', url: profileUrl, cta: 'Completar perfil' },
            { emoji: '💼', title: 'Publica tu primer servicio', desc: 'Define sesiones o bonos para que tus clientes reserven.', url: scheduleOrServicesUrl, cta: 'Crear servicio' },
            { emoji: '💳', title: 'Activa cobros online', desc: 'Conecta Stripe y empieza a cobrar directamente.', url: `${appUrl}/dashboard/gyms/${gymId}/settings/billing`, cta: 'Conectar Stripe' },
          ]
        : [
            { emoji: '🎨', title: 'Viste la identidad de tu Box', desc: 'Logo, descripción y dirección. 2 minutos.', url: profileUrl, cta: 'Configurar perfil' },
            { emoji: '📅', title: 'Publica tu primera clase', desc: 'Abre cupos en la agenda para habilitar Check-in QR.', url: scheduleOrServicesUrl, cta: 'Crear clase' },
            { emoji: '👥', title: 'Suma tus primeros atletas', desc: 'Regístralos o comparte el enlace de tu centro.', url: membersUrl, cta: 'Añadir atletas' },
          ];

    const stepsHtml = steps.map((s, i) => `
        <tr>
          <td style="padding:0 0 12px 0;">
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f3f4f6;border-radius:12px;overflow:hidden;">
              <tr>
                <td width="56" style="background-color:#fef2f2;padding:16px;text-align:center;vertical-align:middle;">
                  <span style="font-size:24px;">${s.emoji}</span>
                </td>
                <td style="padding:14px 16px;vertical-align:middle;">
                  <p style="margin:0 0 2px;font-size:12px;font-weight:900;text-transform:uppercase;letter-spacing:1px;color:#6b7280;">Paso ${i + 1}</p>
                  <p style="margin:0 0 4px;font-size:15px;font-weight:800;color:#111827;">${s.title}</p>
                  <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.5;">${s.desc}</p>
                </td>
                <td width="120" style="padding:14px 16px;vertical-align:middle;text-align:right;">
                  <a href="${s.url}" style="display:inline-block;background-color:#E11D48;color:#ffffff;text-decoration:none;padding:10px 16px;border-radius:50px;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.5px;white-space:nowrap;">${s.cta} →</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>`).join('');

    try {
        const { data, error } = await resend.emails.send({
            from: 'RivalFit <notifications@rivalfit.app>',
            to: [email],
            subject: `¡${gymName} ya está en Rival Fit! 3 pasos para activarlo`,
            html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bienvenido a Rival Fit</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        <!-- HEADER -->
        <tr><td style="background-color:#08090d;border-radius:16px 16px 0 0;padding:40px 48px 32px;text-align:center;">
          <div style="display:inline-block;background-color:#E11D48;border-radius:12px;padding:10px 20px;margin-bottom:24px;">
            <span style="color:#ffffff;font-size:18px;font-weight:900;font-style:italic;letter-spacing:-0.5px;text-transform:uppercase;">RIVAL FIT</span>
          </div>
          <div style="width:40px;height:3px;background-color:#E11D48;margin:0 auto 20px;border-radius:2px;"></div>
          <p style="color:#9ca3af;font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;margin:0;">¡Bienvenido al equipo!</p>
          <h2 style="color:#ffffff;font-size:24px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-0.5px;margin:8px 0 0;">${gymName}</h2>
        </td></tr>

        <!-- RED BAND -->
        <tr><td style="background-color:#E11D48;padding:14px 48px;">
          <p style="margin:0;color:#ffffff;font-size:12px;font-weight:800;letter-spacing:4px;text-transform:uppercase;text-align:center;">Tu prueba de 2 meses ha comenzado</p>
        </td></tr>

        <!-- BODY -->
        <tr><td style="background-color:#ffffff;padding:40px 48px;">
          <h1 style="margin:0 0 8px;font-size:28px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-1px;color:#08090d;">¡HOLA, ${ownerName.split(' ')[0].toUpperCase()}!</h1>
          <div style="width:48px;height:4px;background-color:#E11D48;border-radius:2px;margin:16px 0 24px;"></div>
          <p style="margin:0 0 24px;font-size:16px;line-height:1.7;color:#374151;">
            Tu centro <strong>${gymName}</strong> ya está activo en Rival Fit. Tienes <strong>2 meses de prueba Pro gratuitos</strong> para explorar todo sin restricciones.
          </p>
          <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#6b7280;">
            Sigue estos 3 pasos para aprovechar al máximo la plataforma y dar acceso a tus atletas:
          </p>

          <!-- STEPS -->
          <table width="100%" cellpadding="0" cellspacing="0">
            ${stepsHtml}
          </table>

          <!-- MAIN CTA -->
          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 0 16px;">
            <a href="${dashboardUrl}" style="display:inline-block;background-color:#08090d;color:#ffffff;text-decoration:none;padding:18px 48px;border-radius:50px;font-size:14px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;">Ir al Dashboard →</a>
          </td></tr></table>
        </td></tr>

        <!-- QUICK LINKS -->
        <tr><td style="background-color:#f9fafb;border:1px solid #f3f4f6;padding:24px 48px;">
          <p style="margin:0 0 14px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:2px;color:#9ca3af;text-align:center;">Accesos rápidos</p>
          <table width="100%" cellpadding="0" cellspacing="0"><tr>
            <td align="center" style="padding:0 6px;">
              <a href="${publicUrl}" style="display:inline-block;background-color:#ffffff;border:1px solid #e5e7eb;color:#374151;text-decoration:none;padding:10px 20px;border-radius:50px;font-size:12px;font-weight:700;">Ver página pública</a>
            </td>
            <td align="center" style="padding:0 6px;">
              <a href="${appUrl}/dashboard/gyms/${gymId}/settings/billing" style="display:inline-block;background-color:#ffffff;border:1px solid #e5e7eb;color:#374151;text-decoration:none;padding:10px 20px;border-radius:50px;font-size:12px;font-weight:700;">Configurar pagos</a>
            </td>
            <td align="center" style="padding:0 6px;">
              <a href="${appUrl}/dashboard/gyms/${gymId}/tv" style="display:inline-block;background-color:#ffffff;border:1px solid #e5e7eb;color:#374151;text-decoration:none;padding:10px 20px;border-radius:50px;font-size:12px;font-weight:700;">Box TV Arena</a>
            </td>
          </tr></table>
        </td></tr>

        <!-- FOOTER -->
        <tr><td style="background-color:#08090d;border-radius:0 0 16px 16px;padding:28px 48px;text-align:center;">
          <p style="margin:0 0 8px;color:#6b7280;font-size:12px;">¿Tienes dudas? Responde a este correo y te ayudamos.</p>
          <p style="margin:0;color:#374151;font-size:11px;">© 2026 Rival Fit · <a href="${appUrl}" style="color:#E11D48;text-decoration:none;">rivalfit.app</a></p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`,
        });

        if (error) {
            console.error("Resend GymOwner Error:", error);
            return { error: error.message };
        }

        return { success: true, data };
    } catch (err: any) {
        console.error("sendGymOwnerWelcomeEmail Error:", err);
        return { error: err.message || "Error al enviar el correo al propietario" };
    }
}

// ─── Helpers de HTML compartidos ───────────────────────────────────────────

function emailHeader(gymName: string, tagline: string) {
    return `
    <tr><td style="background-color:#08090d;border-radius:16px 16px 0 0;padding:40px 48px 32px;text-align:center;">
      <div style="display:inline-block;background-color:#E11D48;border-radius:12px;padding:10px 20px;margin-bottom:24px;">
        <span style="color:#ffffff;font-size:18px;font-weight:900;font-style:italic;letter-spacing:-0.5px;text-transform:uppercase;">RIVAL FIT</span>
      </div>
      <div style="width:40px;height:3px;background-color:#E11D48;margin:0 auto 16px;border-radius:2px;"></div>
      <p style="color:#9ca3af;font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;margin:0 0 6px;">${tagline}</p>
      <h2 style="color:#ffffff;font-size:22px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-0.5px;margin:0;">${gymName}</h2>
    </td></tr>`;
}

function emailFooter() {
    return `
    <tr><td style="background-color:#08090d;border-radius:0 0 16px 16px;padding:28px 48px;text-align:center;">
      <p style="margin:0 0 8px;color:#ffffff;font-size:13px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;">RIVAL FIT</p>
      <p style="margin:0;color:#6b7280;font-size:11px;line-height:1.6;">Plataforma deportiva potenciada por IA<br>© 2026 Rival Fit. Todos los derechos reservados.</p>
      <p style="margin:12px 0 0;color:#4b5563;font-size:10px;">Recibes este correo porque eres propietario de un centro en Rival Fit.</p>
    </td></tr>`;
}

function pendingStepCard(emoji: string, title: string, cta: string, url: string) {
    return `
    <tr><td style="padding:0 0 12px;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef2f2;border-radius:12px;border-left:4px solid #E11D48;">
        <tr>
          <td style="padding:16px 20px;vertical-align:middle;">
            <span style="font-size:22px;">${emoji}</span>
          </td>
          <td style="padding:16px 0;vertical-align:middle;width:100%;">
            <p style="margin:0 0 4px;font-size:13px;font-weight:800;color:#111827;text-transform:uppercase;letter-spacing:0.5px;">${title}</p>
            <a href="${url}" style="font-size:12px;color:#E11D48;font-weight:700;text-decoration:none;">${cta} →</a>
          </td>
        </tr>
      </table>
    </td></tr>`;
}

// ─── Email día 3 ────────────────────────────────────────────────────────────

export async function sendOwnerFollowupDay3Email(
    email: string,
    ownerName: string,
    gymName: string,
    gymId: string,
    pendingSteps: { emoji: string; title: string; cta: string; url: string }[]
) {
    if (!resend) return { error: "Resend no inicializado." };

    const firstName = ownerName.split(' ')[0];
    const dashboardUrl = `https://rivalfit.app/dashboard/gyms/${gymId}`;
    const stepsHtml = pendingSteps.map(s => pendingStepCard(s.emoji, s.title, s.cta, s.url)).join('');

    try {
        const { data, error } = await resend.emails.send({
            from: 'RivalFit <notifications@rivalfit.app>',
            to: [email],
            subject: `${firstName}, tu centro ${gymName} necesita 3 minutos más`,
            html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Activa tu centro en Rival Fit</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        ${emailHeader(gymName, 'Lleva 3 días con nosotros')}

        <!-- AMBER BAND -->
        <tr><td style="background-color:#f59e0b;padding:14px 48px;">
          <p style="margin:0;color:#ffffff;font-size:12px;font-weight:800;letter-spacing:4px;text-transform:uppercase;text-align:center;">⚡ Pasos pendientes para activarse al 100%</p>
        </td></tr>

        <!-- BODY -->
        <tr><td style="background-color:#ffffff;padding:40px 48px;">
          <h1 style="margin:0 0 8px;font-size:28px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-1px;color:#08090d;">¡HOLA, ${firstName.toUpperCase()}!</h1>
          <div style="width:48px;height:4px;background-color:#E11D48;border-radius:2px;margin:16px 0 24px;"></div>

          <p style="margin:0 0 20px;font-size:16px;line-height:1.7;color:#374151;">
            Han pasado 3 días desde que creaste <strong>${gymName}</strong> en Rival Fit y todavía te quedan algunos pasos para que tus atletas puedan reservar y tu centro aparezca completo en el feed.
          </p>
          <p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#6b7280;">
            Solo te llevará <strong>3 minutos</strong> completarlos:
          </p>

          <!-- PENDING STEPS -->
          <table width="100%" cellpadding="0" cellspacing="0">
            ${stepsHtml}
          </table>

          <!-- STAT CALLOUT -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
            <tr><td style="background-color:#08090d;border-radius:12px;padding:20px 24px;text-align:center;">
              <p style="margin:0 0 4px;color:#9ca3af;font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase;">Dato de la semana</p>
              <p style="margin:0;color:#ffffff;font-size:17px;font-weight:900;line-height:1.4;">Los centros que completan su perfil en los primeros 7 días consiguen <span style="color:#E11D48;">3× más</span> solicitudes de prueba desde el feed.</p>
            </tr></table>
          </table>

          <!-- CTA -->
          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 0 8px;">
            <a href="${dashboardUrl}" style="display:inline-block;background-color:#E11D48;color:#ffffff;text-decoration:none;padding:18px 48px;border-radius:50px;font-size:14px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;">Terminar configuración →</a>
          </td></tr></table>
        </td></tr>

        ${emailFooter()}
      </table>
    </td></tr>
  </table>
</body>
</html>`,
        });
        if (error) return { error: error.message };
        return { success: true, data };
    } catch (err: any) {
        return { error: err.message || "Error en sendOwnerFollowupDay3Email" };
    }
}

// ─── Email día 7 ────────────────────────────────────────────────────────────

export async function sendOwnerFollowupDay7Email(
    email: string,
    ownerName: string,
    gymName: string,
    gymId: string,
    pendingSteps: { emoji: string; title: string; cta: string; url: string }[]
) {
    if (!resend) return { error: "Resend no inicializado." };

    const firstName = ownerName.split(' ')[0];
    const dashboardUrl = `https://rivalfit.app/dashboard/gyms/${gymId}`;
    const membersUrl = `https://rivalfit.app/dashboard/gyms/${gymId}/members`;
    const stepsHtml = pendingSteps.map(s => pendingStepCard(s.emoji, s.title, s.cta, s.url)).join('');

    try {
        const { data, error } = await resend.emails.send({
            from: 'RivalFit <notifications@rivalfit.app>',
            to: [email],
            subject: `${gymName}: lleva 7 días inactivo — te explicamos por qué importa`,
            html: `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Activa tu centro ahora</title></head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

        ${emailHeader(gymName, '7 días — ¿Todo bien?')}

        <!-- RED BAND -->
        <tr><td style="background-color:#E11D48;padding:14px 48px;">
          <p style="margin:0;color:#ffffff;font-size:12px;font-weight:800;letter-spacing:4px;text-transform:uppercase;text-align:center;">🔥 Tu prueba de 2 meses sigue corriendo</p>
        </td></tr>

        <!-- BODY -->
        <tr><td style="background-color:#ffffff;padding:40px 48px;">
          <h1 style="margin:0 0 8px;font-size:28px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-1px;color:#08090d;">${firstName.toUpperCase()}, ¿SIGUES AHÍ?</h1>
          <div style="width:48px;height:4px;background-color:#E11D48;border-radius:2px;margin:16px 0 24px;"></div>

          <p style="margin:0 0 20px;font-size:16px;line-height:1.7;color:#374151;">
            Han pasado <strong>7 días</strong> desde que registraste <strong>${gymName}</strong> y el centro aún no está activado por completo. Mientras tanto, atletas que buscan un box en tu zona no pueden encontrarte.
          </p>

          <!-- URGENCY BOX -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 28px;">
            <tr><td style="background-color:#fef2f2;border-radius:12px;padding:20px 24px;border:1px solid #fecdd3;">
              <p style="margin:0 0 12px;font-size:13px;font-weight:800;color:#E11D48;text-transform:uppercase;letter-spacing:1px;">Lo que te estás perdiendo cada semana:</p>
              <p style="margin:0 0 8px;font-size:14px;color:#374151;">📍 Atletas que buscan centros cerca de tu ciudad no ven tu perfil</p>
              <p style="margin:0 0 8px;font-size:14px;color:#374151;">📅 Sin horario publicado, nadie puede reservar ni probar</p>
              <p style="margin:0;font-size:14px;color:#374151;">💰 Sin Stripe conectado, los pagos de membresías no llegan a tu cuenta</p>
            </td></tr>
          </table>

          ${pendingSteps.length > 0 ? `
          <p style="margin:0 0 20px;font-size:15px;font-weight:700;color:#111827;">Pasos que aún faltan:</p>
          <table width="100%" cellpadding="0" cellspacing="0">
            ${stepsHtml}
          </table>
          ` : `
          <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#374151;">
            Tu configuración está al 100% 🎉 — lo único que falta es que compartas el enlace de tu centro con tus atletas para que se apunten.
          </p>
          `}

          <!-- HELP OFFER -->
          <table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
            <tr><td style="background-color:#f9fafb;border-radius:12px;padding:20px 24px;border:1px solid #e5e7eb;">
              <p style="margin:0 0 8px;font-size:14px;font-weight:800;color:#111827;">¿Necesitas ayuda para empezar?</p>
              <p style="margin:0;font-size:13px;color:#6b7280;line-height:1.6;">Escríbenos a <a href="mailto:soporte@rivalfit.app" style="color:#E11D48;font-weight:700;">soporte@rivalfit.app</a> y te ayudamos a configurar tu centro en menos de 15 minutos.</p>
            </td></tr>
          </table>

          <!-- CTA -->
          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0;">
            <a href="${dashboardUrl}" style="display:inline-block;background-color:#E11D48;color:#ffffff;text-decoration:none;padding:18px 48px;border-radius:50px;font-size:14px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;margin-bottom:12px;">Activar mi centro ahora →</a>
          </td></tr></table>
          <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:0 0 8px;">
            <a href="${membersUrl}" style="display:inline-block;border:2px solid #08090d;color:#08090d;text-decoration:none;padding:14px 40px;border-radius:50px;font-size:13px;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:1px;">Invitar mis primeros atletas →</a>
          </td></tr></table>
        </td></tr>

        ${emailFooter()}
      </table>
    </td></tr>
  </table>
</body>
</html>`,
        });
        if (error) return { error: error.message };
        return { success: true, data };
    } catch (err: any) {
        return { error: err.message || "Error en sendOwnerFollowupDay7Email" };
    }
}
