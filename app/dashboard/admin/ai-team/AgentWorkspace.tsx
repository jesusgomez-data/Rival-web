'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Terminal,
  Lightbulb,
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowUpRight,
  RefreshCw,
  Send,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import CoachMessageRenderer from '@/components/coach/CoachMessageRenderer';
import type { Agent } from './AITeamDashboard';

interface AgentWorkspaceProps {
  agent: Agent;
  onRefreshData?: () => Promise<void> | void;
  isRefreshing?: boolean;
  externalPrompt?: { text: string; nonce: number } | null;
}

export default function AgentWorkspace({
  agent,
  onRefreshData,
  isRefreshing = false,
  externalPrompt = null,
}: AgentWorkspaceProps) {
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [userInput, setUserInput] = useState('');
  const [conversation, setConversation] = useState<{ role: 'user' | 'agent'; text: string; provider?: string }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const terminalRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPromptNonceRef = useRef<number>(0);

  // Sync terminal lines whenever agent OR real terminalLines update (no leaked timers)
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setTerminalLines([]);
    let idx = 0;
    const lines = agent.terminalLines || [];

    const addLine = () => {
      if (idx < lines.length) {
        const nextLine = lines[idx];
        idx++;
        setTerminalLines((prev) => [...prev, nextLine]);
        timerRef.current = setTimeout(addLine, 120);
      }
    };

    timerRef.current = setTimeout(addLine, 80);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [agent.id, agent.terminalLines]);

  // Reset conversation when switching agents
  useEffect(() => {
    setConversation([]);
  }, [agent.id]);

  // Auto-scroll terminal/chat container
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [terminalLines, conversation, isLoading]);

  const sendMessageText = async (rawMsg: string) => {
    const msg = rawMsg.trim();
    if (!msg || isLoading) return;

    setUserInput('');
    const historySnapshot = [...conversation];
    setConversation((prev) => [...prev, { role: 'user', text: msg }]);
    setIsLoading(true);

    try {
      const res = await fetch('/api/ai-agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agent.id,
          message: msg,
          conversationHistory: historySnapshot,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al contactar al agente');
      }

      setConversation((prev) => [
        ...prev,
        { role: 'agent', text: data.response, provider: data.providerUsed },
      ]);
    } catch (err: any) {
      setConversation((prev) => [
        ...prev,
        { role: 'agent', text: `No se pudo procesar la consulta: ${err.message || 'error temporal'}.` },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Triggered when CEO clicks an opportunity in RIVAL COMMAND to consult this agent
  useEffect(() => {
    if (externalPrompt && externalPrompt.nonce !== lastPromptNonceRef.current) {
      lastPromptNonceRef.current = externalPrompt.nonce;
      sendMessageText(externalPrompt.text);
    }
  }, [externalPrompt]);

  const handleRefresh = async () => {
    setConversation([]);
    if (onRefreshData) {
      await onRefreshData();
    }
  };

  const quickPrompts: Record<string, string[]> = {
    ceo: [
      '¿Qué 3 acciones de hoy generan más MRR esta semana?',
      'Dame un guion de cierre para los centros en prueba',
    ],
    cmo: [
      'Diseña una campaña de reactivación para atletas inactivos',
      '¿Cómo convertimos mejor nuestras visitas mensuales?',
    ],
    cfo: [
      'Calcula cómo llegar a €1.000 MRR con el pipeline actual',
      'Propón una oferta anual con descuento para caja rápida',
    ],
    coo: [
      'Plan de onboarding de 48h para que los centros activen Stripe',
      'Prioridades operativas y de soporte para hoy',
    ],
    cto: [
      '¿Qué automatizaciones técnicas nos darían más retención?',
      'Revisa cuellos de botella en conversión y activación',
    ],
  };

  const Icon = agent.icon;

  return (
    <div className="space-y-5">
      {/* ── AGENT HEADER + REAL KPIs ───────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={cn(
                'w-12 h-12 rounded-xl flex items-center justify-center border shrink-0',
                agent.bgColor,
                agent.borderColor
              )}
            >
              <Icon className={cn('w-6 h-6', agent.textColor)} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-heading font-black uppercase tracking-tight text-foreground">
                  {agent.name}
                </h2>
                <span className={cn('px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border', agent.bgColor, agent.textColor, agent.borderColor)}>
                  {agent.role}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{agent.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', isRefreshing && 'animate-spin')} />
            <span>{isRefreshing ? 'Actualizando...' : 'Actualizar datos'}</span>
          </button>
        </div>

        {/* KPIs Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          {agent.kpis.map((kpi, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl bg-muted/35 border border-border"
            >
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                {kpi.label}
              </p>
              <p className="text-xl sm:text-2xl font-heading font-black text-foreground mt-1 leading-none">
                {kpi.value}
              </p>
              <p className={cn('text-[11px] font-mono mt-1.5', kpi.positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-red')}>
                {kpi.change}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* ── MAIN WORKSPACE: CHAT + RECS & TASKS ────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT (7 cols): Live Executive Console & Chat */}
        <div className="lg:col-span-7 bg-card border border-border rounded-2xl overflow-hidden flex flex-col min-h-[480px] max-h-[620px]">
          <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-brand-red" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                Consola directa · {agent.role}
              </span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground">
              Datos en tiempo real
            </span>
          </div>

          <div
            ref={terminalRef}
            className="flex-1 p-4 overflow-y-auto space-y-3 custom-scrollbar"
          >
            {/* Real-time snapshot readout */}
            <div className="rounded-xl bg-zinc-950 border border-border/60 p-3.5 font-mono text-[11px] space-y-1.5 text-zinc-300">
              {terminalLines.map((line, i) => (
                <p
                  key={i}
                  className={cn(
                    'leading-relaxed',
                    line.includes('[OK]') && 'text-emerald-400',
                    (line.includes('[PIPELINE]') || line.includes('[ALERTA]')) && 'text-amber-400',
                    line.includes('[SAAS') && 'text-white font-semibold'
                  )}
                >
                  {line}
                </p>
              ))}
            </div>

            {/* Quick prompts when no conversation yet */}
            {conversation.length === 0 && (
              <div className="pt-1 space-y-2">
                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                  Consultas rápidas sugeridas
                </p>
                <div className="flex flex-wrap gap-2">
                  {(quickPrompts[agent.id] || []).map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendMessageText(q)}
                      disabled={isLoading}
                      className="text-left text-xs px-3 py-2 rounded-lg bg-muted/50 hover:bg-muted border border-border text-foreground transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation */}
            {conversation.map((msg, idx) => (
              <div
                key={idx}
                className={cn(
                  'rounded-xl p-3.5 text-sm',
                  msg.role === 'user'
                    ? 'bg-brand-red/10 border border-brand-red/20 ml-6'
                    : 'bg-muted/40 border border-border mr-2'
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className={cn('text-[10px] font-mono font-bold uppercase tracking-wider', msg.role === 'user' ? 'text-brand-red' : agent.textColor)}>
                    {msg.role === 'user' ? 'CEO (Tú)' : `${agent.name} · ${agent.role}`}
                  </span>
                  {msg.provider && (
                    <span className="text-[9px] font-mono text-muted-foreground">
                      {msg.provider}
                    </span>
                  )}
                </div>
                {msg.role === 'user' ? (
                  <p className="text-foreground text-sm whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <CoachMessageRenderer content={msg.text} />
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl bg-muted/30 border border-border text-xs text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-brand-red" />
                <span>{agent.name} está analizando los datos en tiempo real...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessageText(userInput);
            }}
            className="p-3 border-t border-border bg-muted/20 flex items-center gap-2"
          >
            <ChevronRight className="w-4 h-4 text-brand-red shrink-0" />
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder={`Pregunta a ${agent.name} (${agent.role}) sobre el negocio...`}
              disabled={isLoading}
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
            <button
              type="submit"
              disabled={!userInput.trim() || isLoading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold transition-colors disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Consultar</span>
            </button>
          </form>
        </div>

        {/* RIGHT (5 cols): Clickable Recommendations + Strategic Priorities */}
        <div className="lg:col-span-5 space-y-5">
          {/* Actionable Recommendations */}
          <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-brand-red" />
                <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                  Recomendaciones accionables
                </h3>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">Clic para ejecutar</span>
            </div>

            <div className="space-y-2">
              {agent.recommendations.map((rec, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() =>
                    sendMessageText(
                      `Desarrolla un plan de ejecución paso a paso (con mensajes/guiones listos para usar hoy) para esta recomendación: "${rec}"`
                    )
                  }
                  className="w-full text-left group p-3 rounded-xl bg-muted/35 hover:bg-muted/70 border border-border hover:border-brand-red/30 transition-all flex items-start gap-2.5 disabled:opacity-50"
                >
                  <ArrowUpRight className="w-4 h-4 text-brand-red shrink-0 mt-0.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  <span className="text-xs text-foreground/90 leading-relaxed">{rec}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Priority Roadmap / KPIs progress */}
          <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                Objetivos activos del área
              </h3>
              <span className="text-[10px] font-mono text-muted-foreground">{agent.tasks.length} focos</span>
            </div>

            <div className="space-y-3">
              {agent.tasks.map((task) => {
                const StatusIcon =
                  task.progress >= 80
                    ? CheckCircle2
                    : task.priority === 'high'
                    ? AlertCircle
                    : Circle;

                return (
                  <div key={task.id} className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <StatusIcon
                          className={cn(
                            'w-3.5 h-3.5 mt-0.5 shrink-0',
                            task.progress >= 80
                              ? 'text-emerald-500'
                              : task.priority === 'high'
                              ? 'text-brand-red'
                              : 'text-muted-foreground'
                          )}
                        />
                        <p className="text-xs font-semibold text-foreground leading-snug">{task.title}</p>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-muted-foreground shrink-0">
                        {task.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          task.progress >= 80 ? 'bg-emerald-500' : 'bg-brand-red'
                        )}
                        style={{ width: `${Math.max(4, Math.min(100, task.progress))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
