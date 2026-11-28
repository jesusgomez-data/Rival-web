"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, Calendar, Send, ShieldCheck, Building2, User, Phone, Mail, Sparkles, Radio, MessageSquare } from "lucide-react";

interface RequestDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/85 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="dark-section relative w-full max-w-lg bg-gradient-to-b from-[#0f131a] via-[#0a0d13] to-[#06080c] border border-orange-500/30 rounded-[2.5rem] p-6 sm:p-9 shadow-[0_25px_80px_-15px_rgba(0,0,0,0.9),0_0_50px_rgba(255,107,0,0.15)] z-10 text-white overflow-hidden"
        >
          {/* Glowing gradient rim */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-brand-orange to-transparent" />
          
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {!submitted ? (
            <div>
              {/* Header */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-orange/10 border border-brand-orange/30 text-brand-orange text-[9px] font-mono font-black uppercase tracking-[0.2em] mb-3">
                <Radio className="w-3 h-3 animate-pulse text-brand-orange" />
                <span>DEMO 1-A-1 PERSONALIZADA // 15 MIN</span>
              </div>
              
              <h2 className="text-2xl sm:text-3xl font-outfit font-black uppercase tracking-tight text-white">
                AGENDA TU DEMO <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-orange to-amber-300">EN VIVO</span>
              </h2>
              <p className="text-zinc-400 text-xs sm:text-sm mt-1.5 leading-relaxed font-medium">
                Te mostramos en tiempo real cómo automatizar reservas, cobrar en dólares y fidelizar a tus atletas con la infraestructura de Rival Fit.
              </p>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="text-[9px] font-mono font-black uppercase tracking-widest text-zinc-400 block mb-1">
                    Nombre del Responsable
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      required
                      type="text"
                      placeholder="Ej. Carlos Mendoza"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-orange transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-mono font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      Centro o Box
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        required
                        type="text"
                        placeholder="Ej. Cross Titanium"
                        value={formData.boxName}
                        onChange={(e) => setFormData({ ...formData, boxName: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-orange transition-all font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      Comunidad Estimada
                    </label>
                    <select
                      value={formData.athletesCount}
                      onChange={(e) => setFormData({ ...formData, athletesCount: e.target.value })}
                      className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-orange transition-all font-mono"
                    >
                      <option value="Menos de 50">Menos de 50 atletas</option>
                      <option value="50-100">50 a 100 atletas</option>
                      <option value="100-250">100 a 250 atletas</option>
                      <option value="250+">Más de 250 atletas (Cadena)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-mono font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      WhatsApp de Contacto
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        required
                        type="tel"
                        placeholder="+58 412 123 4567"
                        value={formData.whatsapp}
                        onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-orange transition-all font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-mono font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      Correo Electrónico
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        required
                        type="email"
                        placeholder="contacto@box.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-black/60 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-orange transition-all font-medium"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-3 bg-gradient-to-r from-brand-orange via-orange-500 to-amber-500 hover:brightness-110 text-white py-4 rounded-xl font-outfit font-black uppercase tracking-widest text-xs shadow-[0_0_30px_rgba(255,107,0,0.4)] flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98]"
                >
                  <Send className="w-4 h-4" />
                  <span>Confirmar & Abrir WhatsApp</span>
                </button>

                <div className="flex items-center justify-center gap-2 text-[9px] font-mono font-bold text-zinc-400 uppercase tracking-wider text-center pt-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Migración de datos guiada en 24h · Sin compromiso</span>
                </div>
              </form>
            </div>
          ) : (
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-outfit font-black uppercase tracking-tight text-white">
                ¡SOLICITUD ENVIADA!
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm max-w-sm mx-auto leading-relaxed font-medium">
                Hemos preparado tu sesión. Nuestro equipo se conectará contigo por WhatsApp para coordinar el horario de la demo de 15 minutos.
              </p>
              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href="https://wa.me/34674885902?text=Hola%20Rival%20Fit%2C%20acabo%20de%20solicitar%20una%20demo%20para%20mi%20centro"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-6 py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-black uppercase tracking-wider transition-all flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WhatsApp Directo (+34 674 88 59 02)</span>
                </a>
                <button
                  onClick={() => { setSubmitted(false); onClose(); }}
                  className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-mono font-black uppercase tracking-wider text-white transition-all cursor-pointer"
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
