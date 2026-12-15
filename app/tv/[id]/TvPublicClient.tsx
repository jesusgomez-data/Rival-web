'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Trophy, Medal } from 'lucide-react';

interface Props {
  org: { id: string; name: string; logo_url?: string | null; city?: string | null };
  primaryWod: { id: string; content: string } | null;
  todayClasses: Array<{ id: string; name: string; scheduled_time: string }>;
  classResults: Array<{ id: string; class_id: string; score: string; score_type?: string | null }>;
}

export default function TvPublicClient({ org, primaryWod, todayClasses, classResults }: Props) {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState('');

  // Live clock
  useEffect(() => {
    const tick = () =>
      setCurrentTime(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-refresh data every 60 s
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 60_000);
    return () => clearInterval(id);
  }, [router]);

  const wodData = primaryWod
    ? (() => { try { return JSON.parse(primaryWod.content); } catch { return { workout: primaryWod.content }; } })()
    : null;

  // Build ranked leaderboard from most recent class with results
  const latestClassWithResults = [...todayClasses].reverse().find(c =>
    classResults.some(r => r.class_id === c.id)
  );
  const leaderboard = latestClassWithResults
    ? classResults
        .filter(r => r.class_id === latestClassWithResults.id)
        .slice(0, 8)
    : [];

  const rankColors = ['text-amber-400', 'text-slate-300', 'text-orange-400'];

  return (
    <div
      className="fixed inset-0 bg-[#040406] text-white flex flex-col overflow-hidden select-none"
      style={{ fontFamily: 'sans-serif' }}
    >
      {/* Top accent line */}
      <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-brand-red via-brand-orange to-brand-red z-10" />

      {/* Atmospheric glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-brand-red/12 blur-[160px]" />
        <div className="absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full bg-brand-orange/10 blur-[160px]" />
      </div>

      {/* Header */}
      <header className="relative z-10 h-24 bg-[#08090d]/90 border-b border-white/10 backdrop-blur-xl px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          {org.logo_url ? (
            <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-brand-red/50 bg-black shadow-[0_0_20px_rgba(239,68,68,0.25)] shrink-0">
              <Image src={org.logo_url} alt={org.name} width={56} height={56} className="object-cover w-full h-full" />
            </div>
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-red to-brand-orange flex items-center justify-center text-white font-black italic text-3xl shadow-[0_0_24px_rgba(239,68,68,0.4)] shrink-0">
              {org.name?.[0]?.toUpperCase() || 'R'}
            </div>
          )}
          <div>
            <h1 className="text-4xl font-black italic uppercase tracking-wide leading-none">{org.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Image src="/logo.svg" alt="RivalFit" width={14} height={14} className="w-3.5 h-3.5 opacity-70" />
              <p className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-[0.25em]">
                RIVAL<span className="text-brand-red">FIT</span>{" // BOX TV ARENA"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          {/* Today's classes */}
          {todayClasses.length > 0 && (
            <div className="hidden md:flex items-center gap-3">
              {todayClasses.slice(0, 4).map(c => (
                <div key={c.id} className="text-center px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs font-mono font-black text-white">
                    {new Date(c.scheduled_time).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="text-[9px] text-zinc-500 uppercase font-mono truncate max-w-[80px]">{c.name}</p>
                </div>
              ))}
            </div>
          )}
          {/* Live clock */}
          <div className="text-right">
            <div className="text-3xl font-mono font-black text-white tabular-nums">{currentTime}</div>
            <div className="flex items-center justify-end gap-1.5 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-ping" />
              <span className="text-[10px] font-mono text-brand-red uppercase tracking-widest font-black">EN VIVO</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-7 min-h-0 overflow-hidden">

        {/* WOD */}
        <div className="lg:col-span-7 bg-[#090a0f]/90 border border-white/10 rounded-3xl p-7 flex flex-col overflow-hidden">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-1.5 h-6 rounded-full bg-brand-red" />
            <h2 className="text-xs font-mono font-black uppercase tracking-[0.3em] text-brand-red">WOD del Día</h2>
          </div>

          {wodData ? (
            <div className="flex-1 overflow-y-auto space-y-3 text-zinc-100 text-sm leading-relaxed custom-scrollbar">
              {wodData.format && (
                <p className="text-xl font-black italic uppercase text-white">{wodData.format}</p>
              )}
              {wodData.workout && (
                <pre className="whitespace-pre-wrap font-sans text-base text-zinc-200 leading-relaxed">{wodData.workout}</pre>
              )}
              {wodData.exercises && Array.isArray(wodData.exercises) && wodData.exercises.map((ex: any, i: number) => (
                <div key={i} className="flex items-start gap-3 py-2 border-b border-white/5">
                  <span className="text-xs font-mono text-zinc-500 w-5 shrink-0 mt-0.5">{i + 1}.</span>
                  <div>
                    <p className="font-bold text-white">{ex.name || ex.exercise}</p>
                    {ex.reps && <p className="text-sm text-zinc-400">{ex.reps} reps {ex.weight ? `· ${ex.weight}` : ''}</p>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 opacity-50">
              <div className="text-5xl">🏋️</div>
              <p className="text-lg font-black italic uppercase text-zinc-400">Sin WOD publicado hoy</p>
              <p className="text-xs text-zinc-600">El coach publicará el WOD desde el panel</p>
            </div>
          )}
        </div>

        {/* Leaderboard */}
        <div className="lg:col-span-5 bg-[#090a0f]/90 border border-white/10 rounded-3xl p-7 flex flex-col overflow-hidden">
          <div className="flex items-center gap-3 mb-5">
            <Trophy className="w-4 h-4 text-amber-400" />
            <h2 className="text-xs font-mono font-black uppercase tracking-[0.3em] text-amber-400">
              Ranking{latestClassWithResults ? ` · ${latestClassWithResults.name}` : ''}
            </h2>
          </div>

          {leaderboard.length > 0 ? (
            <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar">
              {leaderboard.map((r, idx) => (
                <div
                  key={r.id}
                  className={`flex items-center gap-4 px-4 py-3 rounded-2xl border ${
                    idx === 0
                      ? 'bg-amber-400/10 border-amber-400/30'
                      : 'bg-black/40 border-white/5'
                  }`}
                >
                  <span className={`text-lg font-mono font-black w-6 shrink-0 ${rankColors[idx] ?? 'text-zinc-500'}`}>
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}`}
                  </span>
                  <span className="flex-1 font-bold text-white truncate">Atleta {idx + 1}</span>
                  <span className="font-mono text-sm text-brand-orange font-bold shrink-0">{r.score}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 opacity-50">
              <Medal className="w-10 h-10 text-zinc-600" />
              <p className="text-sm font-black italic uppercase text-zinc-500">Ranking en vivo</p>
              <p className="text-xs text-zinc-600">Los resultados aparecen conforme los atletas finalizan</p>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 h-10 bg-[#08090d]/95 border-t border-white/5 px-8 flex items-center justify-between shrink-0">
        <p className="text-[10px] font-mono text-zinc-600">
          RIVAL<span className="text-brand-red">FIT</span> · BOX TV ARENA
        </p>
        <p className="text-[10px] font-mono text-zinc-700 tabular-nums">
          rivalfit.app/tv/{org.id.slice(0, 8)}…
        </p>
      </footer>
    </div>
  );
}
