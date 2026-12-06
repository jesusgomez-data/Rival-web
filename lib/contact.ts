/**
 * Datos oficiales de contacto de Rival Fit
 * Fuente única de verdad para canales de soporte y ventas.
 */
export const RIVAL_CONTACT = {
  // WhatsApp oficial
  whatsappNumber: "+34674885902",
  whatsappClean: "34674885902",
  whatsappFormatted: "+34 674 88 59 02",
  whatsappUrl: "https://wa.me/34674885902",
  
  // Helpers para URLs con mensajes predeterminados
  getWhatsAppUrl: (message?: string) => {
    if (!message) return "https://wa.me/34674885902";
    return `https://wa.me/34674885902?text=${encodeURIComponent(message)}`;
  },

  // Canales oficiales
  email: "demo@rivalfit.app",
  supportEmail: "soporte@rivalfit.app",
  ceoCoachEmail: process.env.NEXT_PUBLIC_CEO_COACH_EMAIL || "soporte@rivalfit.app",
  instagram: "@rivalfit.app",
  instagramUrl: "https://instagram.com/rivalfit.app",
  websiteUrl: "https://rivalfit.app",
} as const;
