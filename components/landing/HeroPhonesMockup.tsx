"use client";

import { motion } from "framer-motion";
import { 
  Users, Calendar, Flame, Trophy, 
  Home, MessageSquare, Compass, User, PlusCircle, 
  Search, Menu, Bell, Moon, Plus,
  ChevronDown, CheckCircle2, MessageCircle
} from "lucide-react";
import Image from "next/image";

export default function HeroPhonesMockup() {
  return (
    <div className="relative w-full max-w-[620px] h-[580px] sm:h-[630px] flex items-center justify-center select-none">
      {/* Glow / Ambient backdrop */}
      <div className="absolute w-80 h-80 rounded-full bg-brand-red/20 blur-[120px] pointer-events-none -top-10 -left-10" />
      <div className="absolute w-80 h-80 rounded-full bg-brand-orange/15 blur-[120px] pointer-events-none -bottom-10 -right-10" />

      {/* Decorative tech rings */}
      <div className="absolute -inset-4 rounded-full border border-white/[0.04] pointer-events-none" />
      <div className="absolute -inset-14 rounded-full border border-dashed border-white/[0.02] pointer-events-none animate-spin-slow" />

      {/* ========================================================= */}
      {/* TELÉFONO 1: BOX / GIMNASIO ADMIN (Vista real por dentro)    */}
      {/* ========================================================= */}
      <motion.div
        initial={{ opacity: 0, x: -60, y: 20, rotate: -8 }}
        animate={{ opacity: 1, x: 0, y: 0, rotate: -6 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ y: -6, rotate: -3 }}
        className="absolute left-0 sm:left-2 top-4 sm:top-2 z-10 w-[285px] sm:w-[315px] h-[515px] sm:h-[555px] rounded-[3.2rem] p-3 bg-gradient-to-b from-[#2e2e33] via-[#141416] to-[#080809] shadow-[0_30px_70px_-15px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.12)] border border-white/10 flex flex-col backdrop-blur-xl"
      >
        {/* Dynamic Island / Speaker */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-4.5 bg-black rounded-full z-40 border border-white/10 flex items-center justify-between px-2.5">
          <div className="w-2 h-2 rounded-full bg-blue-500/80" />
          <div className="w-1.5 h-1.5 rounded-full bg-brand-red/60 animate-pulse" />
        </div>

        {/* Screen inner container */}
        <div className="w-full h-full bg-[#0a0a0c] rounded-[2.6rem] overflow-hidden flex flex-col pt-7 px-3 pb-2 border border-white/5 relative">
          
          {/* Real Mobile Header (From layout.tsx) */}
          <div className="flex items-center justify-between pb-2 border-b border-white/5 px-1">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-brand-red flex items-center justify-center font-black text-[10px] text-white italic shadow-glow">
                R
              </div>
              <span className="font-heading font-black text-xs text-white uppercase italic tracking-tight">RIVAL</span>
              <span className="text-[7.5px] px-1.5 py-0.5 rounded-md bg-brand-red/15 text-brand-red font-black border border-brand-red/30">
                CENTER
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="relative p-1 text-zinc-400">
                <Bell className="w-3.5 h-3.5" />
                <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-brand-red" />
              </div>
              <div className="w-6 h-6 rounded-full border border-white/15 overflow-hidden relative bg-zinc-800 flex items-center justify-center text-[8px] font-black text-white">
                RM
              </div>
            </div>
          </div>

          {/* Real Center Hero (TrainerDashboard.tsx) */}
          <div className="relative rounded-2xl overflow-hidden border border-white/10 mt-2 p-2.5 bg-gradient-to-br from-zinc-900 via-[#121215] to-zinc-950">
            <div className="absolute inset-0 bg-gradient-to-r from-brand-red/10 via-transparent to-transparent pointer-events-none" />
            <div className="relative z-10 flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red to-[#991b1b] p-0.5 shadow-glow flex-shrink-0">
                <div className="w-full h-full rounded-[10px] bg-black/70 flex items-center justify-center text-white font-black text-xs italic">
                  RF
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[7px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-brand-red/20 border border-brand-red/40 text-brand-red">
                    ⚡ PRO
                  </span>
                  <span className="text-[7px] font-bold px-1.5 py-0.2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400">
                    ✓ Verificado
                  </span>
                </div>
                <h4 className="text-[11px] font-heading font-black italic uppercase text-white truncate tracking-tight mt-0.5">
                  Rival Madrid Central
                </h4>
                <p className="text-[7px] text-zinc-400 font-medium">📍 Madrid, ES</p>
              </div>
            </div>

            {/* Real Strip KPIs */}
            <div className="grid grid-cols-3 gap-1.5 mt-2.5 pt-2 border-t border-white/5">
              <div className="bg-black/40 rounded-lg p-1.5 border border-white/5 text-center">
                <span className="text-[6.5px] font-bold text-zinc-400 uppercase block">Alumnos</span>
                <span className="text-[11px] font-black italic text-white leading-none">142</span>
              </div>
              <div className="bg-black/40 rounded-lg p-1.5 border border-white/5 text-center">
                <span className="text-[6.5px] font-bold text-zinc-400 uppercase block">Sesiones</span>
                <span className="text-[11px] font-black italic text-brand-red leading-none">28/sem</span>
              </div>
              <div className="bg-black/40 rounded-lg p-1.5 border border-white/5 text-center">
                <span className="text-[6.5px] font-bold text-zinc-400 uppercase block">Ingresos</span>
                <span className="text-[11px] font-black italic text-emerald-400 leading-none">$4,850</span>
              </div>
            </div>
          </div>

          {/* Real Section: Agenda de Hoy (TrainerDashboard.tsx) */}
          <div className="mt-2 rounded-2xl bg-zinc-900/50 border border-white/5 p-2">
            <div className="flex items-center justify-between mb-1.5 px-0.5">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-brand-red" />
                <span className="text-[8px] font-black uppercase tracking-wider text-white">Agenda de Hoy</span>
              </div>
              <span className="text-[7px] font-black text-brand-red uppercase">3 Sesiones</span>
            </div>

            <div className="space-y-1.5">
              {/* Class 1 */}
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/[0.03] border border-white/[0.05]">
                <div className="w-9 h-8 rounded-lg bg-brand-red/15 flex flex-col items-center justify-center text-brand-red flex-shrink-0">
                  <span className="text-[8px] font-black leading-none">18:00</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[8px] font-bold text-white truncate">WOD CrossTraining Rx</p>
                  <p className="text-[6.5px] text-zinc-400">18 inscritos · aforo 90%</p>
                </div>
                <span className="text-[7px] px-1.5 py-0.5 rounded bg-brand-red/20 text-brand-red font-black">
                  18/20
                </span>
              </div>

              {/* Class 2 */}
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-white/[0.02] border border-white/[0.03]">
                <div className="w-9 h-8 rounded-lg bg-white/5 flex flex-col items-center justify-center text-zinc-300 flex-shrink-0">
                  <span className="text-[8px] font-black leading-none">19:30</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[8px] font-bold text-zinc-200 truncate">Halterofilia & Snatch</p>
                  <p className="text-[6.5px] text-zinc-400">14 inscritos</p>
                </div>
                <span className="text-[7px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300 font-bold">
                  14/15
                </span>
              </div>
            </div>
          </div>

          {/* Real Section: Mis Alumnos (Check-in real) */}
          <div className="mt-2 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-1 px-0.5">
              <span className="text-[7.5px] font-black uppercase tracking-wider text-zinc-400">Alumnos Recientes</span>
              <span className="text-[7px] font-bold text-zinc-500">142 activos</span>
            </div>
            <div className="space-y-1">
              {[
                { name: "Carlos Mendoza", sub: "Nv.14 · 12.4K XP", status: "ACTIVO" },
                { name: "Lucía Valenzuela", sub: "Nv.9 · 8.2K XP", status: "ACTIVO" }
              ].map((student, i) => (
                <div key={i} className="flex items-center justify-between p-1.5 rounded-lg bg-white/[0.02] border border-white/[0.04]">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-full bg-brand-red/20 text-brand-red font-black text-[7.5px] flex items-center justify-center">
                      {student.name[0]}
                    </div>
                    <div>
                      <p className="text-[8px] font-bold text-white leading-none">{student.name}</p>
                      <p className="text-[6.5px] text-zinc-400 mt-0.5">{student.sub}</p>
                    </div>
                  </div>
                  <span className="text-[6.5px] px-1.5 py-0.2 rounded-full bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
                    {student.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Real Floating Bottom Bar Mobile (Exact layout.tsx inside) */}
          <div className="mt-auto pt-1">
            <div className="bg-[#111114]/90 backdrop-blur-xl border border-white/10 rounded-[1.8rem] px-3 py-1.5 flex items-center justify-around relative">
              <div className="text-brand-red flex flex-col items-center">
                <Home className="w-3.5 h-3.5 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                <span className="w-1 h-1 bg-brand-red rounded-full mt-0.5" />
              </div>
              <div className="text-zinc-500">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              {/* Protruding Center Button */}
              <div className="-top-3 relative">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-red to-[#991b1b] text-white shadow-[0_4px_15px_rgba(220,38,38,0.7)] border-2 border-[#0a0a0c] flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </div>
              </div>
              <div className="text-zinc-500">
                <Users className="w-3.5 h-3.5" />
              </div>
              <div className="text-zinc-500">
                <User className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Home indicator */}
          <div className="w-16 h-0.5 bg-white/20 rounded-full mx-auto mt-1" />
        </div>
      </motion.div>

      {/* ========================================================= */}
      {/* TELÉFONO 2: ATLETA APP (DASHBOARD REAL CON HISTORIAS Y PR) */}
      {/* ========================================================= */}
      <motion.div
        initial={{ opacity: 0, x: 60, y: 30, rotate: 6 }}
        animate={{ opacity: 1, x: 0, y: 0, rotate: 4 }}
        transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        whileHover={{ y: -8, rotate: 2 }}
        className="absolute right-0 sm:right-2 bottom-2 sm:bottom-1 z-20 w-[290px] sm:w-[320px] h-[525px] sm:h-[565px] rounded-[3.2rem] p-3 bg-gradient-to-b from-[#3a3a42] via-[#1a1a20] to-[#0a0a0d] shadow-[0_35px_80px_-15px_rgba(239,68,68,0.25),0_0_0_1px_rgba(255,255,255,0.18)] border border-brand-red/40 flex flex-col backdrop-blur-2xl"
      >
        {/* Glowing top rim highlight */}
        <div className="absolute top-0 inset-x-14 h-[1.5px] bg-gradient-to-r from-transparent via-brand-red to-transparent z-40" />

        {/* Dynamic Island / Speaker */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-24 h-4.5 bg-black rounded-full z-40 border border-white/10 flex items-center justify-start px-2.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
        </div>

        {/* Screen inner container */}
        <div className="w-full h-full bg-[#08080a] rounded-[2.6rem] overflow-hidden flex flex-col pt-7 px-3 pb-2 border border-white/10 relative">
          
          {/* Real Mobile Header (Exact from layout.tsx line 830-878) */}
          <div className="flex items-center justify-between pb-2 border-b border-white/5 px-1">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-brand-red flex items-center justify-center font-black text-[10px] text-white italic shadow-glow">
                R
              </div>
              <span className="font-heading font-black text-xs text-white uppercase italic tracking-tight">RIVAL</span>
              <div className="flex items-center gap-1 ml-1 text-zinc-400">
                <Moon className="w-3 h-3 text-zinc-500" />
                <div className="relative">
                  <Bell className="w-3 h-3 text-zinc-400" />
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-brand-red rounded-full" />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <Menu className="w-3.5 h-3.5 text-zinc-400" />
              <div className="w-6 h-6 rounded-full border border-brand-red/60 overflow-hidden relative bg-zinc-800 flex items-center justify-center text-[8px] font-black text-white ml-0.5">
                AR
              </div>
            </div>
          </div>

          {/* Real StoryBar (Exact from app/dashboard/stories/StoryBar.tsx) */}
          <div className="mt-2 pb-1.5 border-b border-white/5">
            <div className="flex items-center justify-between mb-1 px-1">
              <span className="text-[7px] font-black uppercase tracking-[0.2em] text-zinc-500">HISTORIAS</span>
              <span className="text-[6.5px] font-black text-brand-red uppercase">EN VIVO</span>
            </div>
            
            <div className="flex items-center gap-2 overflow-hidden px-0.5">
              {/* Tu Story / Add */}
              <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                <div className="w-10 h-10 rounded-full border border-dashed border-white/20 flex items-center justify-center bg-white/5">
                  <Plus className="w-3.5 h-3.5 text-white" />
                </div>
                <span className="text-[6.5px] font-bold text-zinc-400 uppercase">Mi Story</span>
              </div>

              {/* PR Story Button */}
              <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                <div className="w-10 h-10 rounded-full border border-brand-red bg-brand-red/10 flex items-center justify-center shadow-glow shadow-brand-red/30">
                  <Trophy className="w-3.5 h-3.5 text-brand-red" />
                </div>
                <span className="text-[6.5px] font-black text-brand-red uppercase">PR</span>
              </div>

              {/* User 1: Carlos (Active glowing story ring) */}
              <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                <div className="w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-tr from-brand-red via-orange-500 to-amber-400 shadow-[0_0_10px_rgba(239,68,68,0.5)]">
                  <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-[8px] font-black text-white">
                    CD
                  </div>
                </div>
                <span className="text-[6.5px] font-bold text-zinc-300 uppercase truncate max-w-[38px]">Carlos</span>
              </div>

              {/* User 2: Maria */}
              <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                <div className="w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-tr from-brand-red via-orange-500 to-amber-400">
                  <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-[8px] font-black text-white">
                    MR
                  </div>
                </div>
                <span className="text-[6.5px] font-bold text-zinc-300 uppercase truncate max-w-[38px]">María</span>
              </div>

              {/* User 3: Alex */}
              <div className="flex flex-col items-center gap-0.5 flex-shrink-0">
                <div className="w-10 h-10 rounded-full p-[1.5px] bg-zinc-800">
                  <div className="w-full h-full rounded-full bg-black flex items-center justify-center text-[8px] font-black text-zinc-400">
                    JL
                  </div>
                </div>
                <span className="text-[6.5px] font-bold text-zinc-500 uppercase truncate max-w-[38px]">Jorge</span>
              </div>
            </div>
          </div>

          {/* Real Hero Welcome Card (app/dashboard/page.tsx line 777-798) */}
          <div className="relative rounded-2xl overflow-hidden border border-white/10 mt-2 p-2.5 bg-gradient-to-r from-zinc-950 via-[#18181c] to-black">
            <div className="absolute inset-0 bg-gradient-to-r from-brand-red/15 to-transparent pointer-events-none" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-brand-red/15 border border-brand-red/30 text-brand-red text-[7px] font-black mb-1">
                <Flame className="w-2 h-2 fill-current" />
                ESTADO EN VIVO
              </div>
              <h3 className="text-xs font-heading font-black italic uppercase text-white tracking-tight leading-none">
                HOLA, <span className="text-brand-red">ALEX</span>
              </h3>
              <p className="text-[7px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5">
                <span className="text-white font-extrabold">14</span> sesiones · <span className="text-white font-extrabold">8</span> rivales
              </p>
            </div>
          </div>

          {/* Real PR Card / Feed Post (PRCard.tsx inside) */}
          <div className="mt-2 rounded-2xl bg-gradient-to-b from-zinc-900/90 to-black border border-brand-red/40 p-2.5 relative overflow-hidden shadow-lg flex-1 flex flex-col justify-between">
            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-brand-red/20 blur-xl pointer-events-none" />

            {/* Post Author */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-full border border-brand-red p-0.5 bg-black flex items-center justify-center text-[7.5px] font-black text-white">
                  AR
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-[8.5px] font-heading font-black italic uppercase text-white">Alex Riviera</span>
                    <span className="text-[6.5px] text-brand-red font-black">Nv.18</span>
                  </div>
                  <p className="text-[6.5px] text-brand-red font-black uppercase tracking-wider flex items-center gap-0.5">
                    <Trophy className="w-2 h-2 fill-current" /> ¡NUEVO PR! • CROSSTRAINING
                  </p>
                </div>
              </div>
              <span className="text-[6.5px] text-zinc-400 font-mono">10:30 AM</span>
            </div>

            {/* Exercise & Weight (Exact PRCard styling) */}
            <div className="my-1.5 p-2 rounded-xl bg-black/60 border border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[6px] font-black text-zinc-400 uppercase tracking-widest block font-mono">
                  EJERCICIO
                </span>
                <h4 className="text-[10px] font-heading font-black text-white italic uppercase tracking-tight">
                  BACK SQUAT
                </h4>
              </div>
              <div className="flex items-baseline gap-0.5">
                <span className="text-lg font-heading font-black text-brand-red italic tracking-tighter leading-none drop-shadow-glow">
                  145
                </span>
                <span className="text-[7.5px] font-black text-brand-red italic uppercase">KG</span>
              </div>
            </div>

            {/* Intensity Bar (From PRCard.tsx) */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[6.5px]">
                <span className="font-bold text-zinc-400 uppercase tracking-wider">INTENSIDAD</span>
                <span className="font-black text-brand-red">95% RPE</span>
              </div>
              <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-brand-red rounded-full shadow-[0_0_8px_rgba(239,68,68,0.7)]" style={{ width: '95%' }} />
              </div>
            </div>

            {/* Social Interactions: Like fist & Comments */}
            <div className="flex items-center justify-between pt-1.5 mt-1 border-t border-white/5 text-zinc-400 text-[7px]">
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-white font-bold">
                  👊 38
                </span>
                <span className="flex items-center gap-1 text-zinc-400">
                  <MessageCircle className="w-2.5 h-2.5" /> 12
                </span>
              </div>
              <span className="text-emerald-400 font-bold">+10kg vs anterior</span>
            </div>
          </div>

          {/* Real Mobile Bottom Navigation Bar (app/dashboard/layout.tsx lines 985-1040) */}
          <div className="mt-auto pt-1">
            <div className="bg-[#111114]/90 backdrop-blur-xl border border-white/10 rounded-[1.8rem] px-3 py-1.5 flex items-center justify-around relative">
              <div className="text-brand-red flex flex-col items-center">
                <Home className="w-3.5 h-3.5 drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                <span className="w-1 h-1 bg-brand-red rounded-full mt-0.5" />
              </div>
              <div className="text-zinc-500">
                <MessageSquare className="w-3.5 h-3.5" />
              </div>
              {/* Protruding Floating Center Red Button with PlusCircle */}
              <div className="-top-3 relative">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-red to-[#991b1b] text-white shadow-[0_6px_18px_rgba(220,38,38,0.7)] border-2 border-[#08080a] flex items-center justify-center hover:scale-105 transition-transform">
                  <PlusCircle className="w-4.5 h-4.5" />
                </div>
              </div>
              <div className="text-zinc-500">
                <Compass className="w-3.5 h-3.5" />
              </div>
              <div className="text-zinc-500">
                <User className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Home indicator */}
          <div className="w-16 h-0.5 bg-white/20 rounded-full mx-auto mt-1" />
        </div>
      </motion.div>
    </div>
  );
}

