"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, Check, MessageSquare } from "lucide-react";

interface RequestDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Guion de la sesión, presentado como los tramos de un WOD (RF-072)
const AGENDA = [
  { time: "00:00", title: "Reservas", detail: "Clases y aforo en automático" },
  { time: "05:00", title: "Cobros", detail: "Cuotas y pagos en dólares" },
  { time: "10:00", title: "Retención", detail: "Cómo fidelizar a tus atletas" },
];

const COMMUNITY_SIZES = [
  { value: "Menos de 50", label: "<50" },
  { value: "50-100", label: "50–100" },
  { value: "100-250", label: "100–250" },
  { value: "250+", label: "250+" },
];

const TEXT_FIELDS = [
  { key: "name", label: "Nombre del responsable", type: "text", placeholder: "Carlos Mendoza", autoComplete: "name" },
  { key: "boxName", label: "Centro o box", type: "text", placeholder: "Cross Titanium", autoComplete: "organization" },
  { key: "whatsapp", label: "WhatsApp de contacto", type: "tel", placeholder: "+58 412 123 4567", autoComplete: "tel" },
  { key: "email", label: "Correo electrónico", type: "email", placeholder: "contacto@box.com", autoComplete: "email" },
] as const;

const LABEL = "block font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500";

export default function RequestDemoModal({ isOpen, onClose }: RequestDemoModalProps) {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    boxName: "",
    whatsapp: "",
    email: "",
    athletesCount: "50-100"
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Mensaje ejecutivo y táctico con formato Markdown de WhatsApp nativo
    const textLines = [
      "⚡ *SOLICITUD DE DEMO // RIVAL FIT OS*",
      "━━━━━━━━━━━━━━━━━━━━━━",
      `🏛️ *Centro / Box:* ${formData.boxName || 'No especificado'}`,
      `👤 *Responsable:* ${formData.name || 'No especificado'}`,
      `👥 *Comunidad:* ${formData.athletesCount}`,
      `📞 *WhatsApp:* ${formData.whatsapp || 'No especificado'}`,
      `✉️ *Email:* ${formData.email || 'No especificado'}`,
      "━━━━━━━━━━━━━━━━━━━━━━",
      "👋 _Hola equipo de Rival Fit, me gustaría agendar la sesión de 15 minutos para ver la plataforma y evaluar la digitalización de mi centro._"
    ];

    const message = encodeURIComponent(textLines.join("\n"));

    // Abrir WhatsApp con el número corporativo
    window.open(`https://wa.me/34674885902?text=${message}`, "_blank");
    setSubmitted(true);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/90"
        />

        {/* Pizarra */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-title"
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 32 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="dark-section relative z-10 w-full max-w-3xl max-h-[92dvh] overflow-y-auto no-scrollbar rounded-md border border-white/10 bg-[#09090B] text-white md:grid md:grid-cols-[16rem_1fr]"
        >
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="absolute top-3 right-3 z-10 p-2 text-zinc-500 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Columna del WOD: tiempo y guion */}
          <aside className="border-b md:border-b-0 md:border-r border-white/10 p-6 md:p-7 flex flex-col">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-brand-red">Time cap</p>
            <p className="font-heading font-bold italic text-5xl md:text-7xl leading-none tabular-nums mt-1">
              15<span className="text-brand-red">:</span>00
            </p>
            <p className="hidden md:block mt-2 text-xs text-zinc-400">Demo en vivo, 1 a 1, con tu centro como ejemplo.</p>

            <ol className="mt-4 md:mt-8 grid grid-cols-3 md:grid-cols-1 gap-3 md:gap-0">
              {AGENDA.map((step) => (
                <li key={step.time} className="border-t-2 md:border-t-0 md:border-l-2 border-brand-red pt-2 md:pt-0 md:pl-4 md:pb-5 md:last:pb-0">
                  <span className="font-mono text-[10px] tabular-nums text-zinc-500">{step.time}</span>
                  <span className="block font-heading font-bold uppercase italic text-sm md:text-lg leading-tight">{step.title}</span>
                  <span className="hidden md:block text-xs text-zinc-400 mt-0.5">{step.detail}</span>
                </li>
              ))}
            </ol>

            <p className="hidden md:block mt-auto pt-6 font-mono text-[10px] uppercase leading-relaxed text-zinc-500">
              Migración de datos guiada en 24h<br />Sin compromiso
            </p>
          </aside>

          {!submitted ? (
            <div className="p-6 md:p-8">
              <h2 id="demo-title" className="font-heading font-bold italic uppercase text-3xl md:text-4xl leading-[0.95] pr-8">
                Agenda tu demo
              </h2>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Apunta tu box en la pizarra y te escribimos para fijar la hora.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {TEXT_FIELDS.map((field) => (
                    <label key={field.key} className="block group">
                      <span className={`${LABEL} group-focus-within:text-brand-red transition-colors`}>{field.label}</span>
                      <input
                        required
                        type={field.type}
                        autoComplete={field.autoComplete}
                        placeholder={field.placeholder}
                        value={formData[field.key]}
                        onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                        className="mt-1 w-full bg-transparent border-0 border-b border-white/20 rounded-none px-0 py-2 text-base text-white placeholder-zinc-600 focus:outline-none focus:border-brand-red transition-colors"
                      />
                    </label>
                  ))}
                </div>

                <fieldset>
                  <legend className={LABEL}>Atletas en tu comunidad</legend>
                  <div className="mt-2 grid grid-cols-4 border border-white/20 rounded-sm divide-x divide-white/20">
                    {COMMUNITY_SIZES.map((size) => (
                      <label key={size.value} className="cursor-pointer">
                        <input
                          type="radio"
                          name="athletesCount"
                          value={size.value}
                          checked={formData.athletesCount === size.value}
                          onChange={(e) => setFormData({ ...formData, athletesCount: e.target.value })}
                          className="sr-only peer"
                        />
                        <span className="block py-2.5 text-center font-heading font-bold text-sm tabular-nums text-zinc-400 peer-checked:bg-brand-red peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-white transition-colors">
                          {size.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <button
                  type="submit"
                  className="group w-full flex items-center justify-between gap-3 bg-brand-red hover:bg-brand-accent text-white px-5 py-4 rounded-sm font-heading font-bold italic uppercase tracking-wide text-base cursor-pointer transition-colors"
                >
                  <span>Confirmar y abrir WhatsApp</span>
                  <ArrowRight className="w-5 h-5 shrink-0 group-hover:translate-x-1 transition-transform" />
                </button>

                <p className="md:hidden text-center font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Migración de datos guiada en 24h · Sin compromiso
                </p>
              </form>
            </div>
          ) : (
            <div className="p-6 md:p-8 flex flex-col justify-center">
              <Check className="w-12 h-12 text-brand-red" strokeWidth={3} />
              <h2 id="demo-title" className="mt-4 font-heading font-bold italic uppercase text-3xl md:text-4xl leading-[0.95]">
                Ya estás en la pizarra
              </h2>
              <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
                Envía el mensaje que hemos preparado en WhatsApp y coordinamos contigo la hora de la demo de 15 minutos.
              </p>
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <a
                  href="https://wa.me/34674885902?text=Hola%20Rival%20Fit%2C%20acabo%20de%20solicitar%20una%20demo%20para%20mi%20centro"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-brand-red hover:bg-brand-accent text-white px-5 py-3 rounded-sm font-heading font-bold uppercase text-sm transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>+34 674 88 59 02</span>
                </a>
                <button
                  onClick={() => { setSubmitted(false); onClose(); }}
                  className="px-5 py-3 rounded-sm border border-white/20 hover:border-white text-sm font-heading font-bold uppercase transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
