"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, Calendar, Send, ShieldCheck, Building2, User, Phone, Mail } from "lucide-react";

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
    // Prepara mensaje de WhatsApp directo para no perder el lead
    const message = encodeURIComponent(
      `¡Hola Rival! 👋 Quiero agendar la demo de 15 minutos para mi centro:\n\n` +
      `👤 Nombre: ${formData.name}\n` +
      `🏋️ Centro / Box: ${formData.boxName}\n` +
      `👥 Atletas estimados: ${formData.athletesCount}\n` +
      `📱 WhatsApp: ${formData.whatsapp}\n` +
      `✉️ Email: ${formData.email}`
    );

    // Abrir WhatsApp en ventana nueva si se desea contacto inmediato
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
          className="relative w-full max-w-lg bg-[#0e0e12] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_30px_rgba(239,68,68,0.15)] z-10 text-white overflow-hidden"
        >
          {/* Glowing gradient rim */}
          <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-brand-red to-transparent" />
          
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
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-red/10 border border-brand-red/20 text-brand-red text-[9px] font-black uppercase tracking-widest mb-3">
                <Calendar className="w-3.5 h-3.5" />
                Demostración 1-a-1 sin compromiso
              </div>
              <h2 className="text-2xl sm:text-3xl font-heading font-black italic uppercase tracking-tight text-white">
                Solicitar Demo de <span className="text-brand-red">15 Minutos</span>
              </h2>
              <p className="text-zinc-400 text-xs sm:text-sm mt-1.5 leading-relaxed">
                Te mostramos en vivo cómo migrar tus hojas de Excel, automatizar check-ins y aumentar la retención de tus atletas.
              </p>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                    Tu Nombre
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                    <input
                      required
                      type="text"
                      placeholder="Ej. Juan Pérez"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full bg-zinc-900/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-red transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      Nombre de tu Centro / Box
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        required
                        type="text"
                        placeholder="Ej. Box Titans"
                        value={formData.boxName}
                        onChange={(e) => setFormData({ ...formData, boxName: e.target.value })}
                        className="w-full bg-zinc-900/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-red transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      Nº de Atletas Aprox.
                    </label>
                    <select
                      value={formData.athletesCount}
                      onChange={(e) => setFormData({ ...formData, athletesCount: e.target.value })}
                      className="w-full bg-zinc-900/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-brand-red transition-all"
                    >
                      <option value="Menos de 50">Menos de 50 atletas</option>
                      <option value="50-100">50 a 100 atletas</option>
                      <option value="100-250">100 a 250 atletas</option>
                      <option value="250+">Más de 250 atletas (Sedes)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      WhatsApp para coordinar hora
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        required
                        type="tel"
                        placeholder="+58 412 123 4567"
                        value={formData.whatsapp}
                        onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                        className="w-full bg-zinc-900/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-red transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] font-black uppercase tracking-widest text-zinc-400 block mb-1">
                      Correo Electrónico
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        required
                        type="email"
                        placeholder="tu@box.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-zinc-900/80 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-brand-red transition-all"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 bg-gradient-to-r from-brand-red to-red-600 hover:from-brand-accent hover:to-red-500 text-white py-3.5 rounded-xl font-black uppercase tracking-[0.15em] text-xs shadow-[0_4px_25px_rgba(239,68,68,0.4)] hover:shadow-[0_4px_35px_rgba(239,68,68,0.6)] flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] active:scale-98"
                >
                  <Send className="w-4 h-4" />
                  Agendar Mi Demo Ahora
                </button>

                <div className="flex items-center justify-center gap-2 text-[8px] font-bold text-zinc-500 uppercase tracking-widest text-center pt-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Migramos los datos de tu box en 24 horas · Sin permanencia
                </div>
              </form>
            </div>
          ) : (
            <div className="py-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h3 className="text-2xl font-black italic uppercase tracking-tight text-white font-heading">
                ¡Solicitud Recibida!
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm max-w-sm mx-auto leading-relaxed">
                Nos pondremos en contacto contigo por WhatsApp en menos de 2 horas para coordinar la videollamada de 15 minutos.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  href="https://wa.me/34674885902?text=Hola%20Rival%20Fit%2C%20acabo%20de%20solicitar%20una%20demo%20para%20mi%20centro"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2"
                >
                  <span>💬 Chat Directo (+34 674 88 59 02)</span>
                </a>
                <button
                  onClick={() => { setSubmitted(false); onClose(); }}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-black uppercase tracking-wider text-white transition-all cursor-pointer"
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
