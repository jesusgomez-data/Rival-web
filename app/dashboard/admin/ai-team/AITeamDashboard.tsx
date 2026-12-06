'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Crown,
  Megaphone,
  Code2,
  Settings2,
  TrendingUp,
  ArrowLeft,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import AgentWorkspace from './AgentWorkspace';
import { getAITeamKPIs, type AgentKPI, type AgentTask } from './actions';

export interface Agent {
  id: 'ceo' | 'cmo' | 'cto' | 'coo' | 'cfo';
  role: string;
  name: string;
  title: string;
  icon: any;
  bgColor: string;
  borderColor: string;
  textColor: string;
  status: 'active' | 'thinking' | 'idle';
  kpis: AgentKPI[];
  tasks: AgentTask[];
  terminalLines: string[];
  recommendations: string[];
}

const AGENT_DEFINITIONS: Array<Omit<Agent, 'status' | 'kpis' | 'tasks' | 'terminalLines' | 'recommendations'>> = [
  {
    id: 'ceo',
    role: 'CEO',
    name: 'Jessica Rodriguez',
    title: 'Estrategia, Conversión B2B & Visión',
    icon: Crown,
    bgColor: 'bg-brand-red/10',
    borderColor: 'border-brand-red/25',
    textColor: 'text-brand-red',
  },
  {
    id: 'cfo',
    role: 'CFO',
    name: 'David Kim',
    title: 'MRR, Pipeline, Pricing & Comisiones',
    icon: TrendingUp,
    bgColor: 'bg-emerald-500/10',
    borderColor: 'border-emerald-500/25',
    textColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'cmo',
    role: 'CMO',
    name: 'Alex Torres',
    title: 'Adquisición, Activación & Campañas',
    icon: Megaphone,
    bgColor: 'bg-blue-500/10',
    borderColor: 'border-blue-500/25',
    textColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'coo',
    role: 'COO',
    name: 'Maya Patel',
    title: 'Soporte, Retención & Operaciones',
    icon: Settings2,
    bgColor: 'bg-amber-500/10',
    borderColor: 'border-amber-500/25',
    textColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'cto',
    role: 'CTO',
    name: 'Sam Chen',
    title: 'Producto, Automatización & Infraestructura',
    icon: Code2,
    bgColor: 'bg-purple-500/10',
    borderColor: 'border-purple-500/25',
    textColor: 'text-purple-600 dark:text-purple-400',
  },
];

interface AITeamDashboardProps {
  embedded?: boolean;
  initialAgentId?: Agent['id'];
  externalPrompt?: { agentId: Agent['id']; text: string; nonce: number } | null;
}

export default function AITeamDashboard({
  embedded = false,
  initialAgentId = 'ceo',
  externalPrompt = null,
}: AITeamDashboardProps) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedId, setSelectedId] = useState<Agent['id']>(initialAgentId);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [metaInfo, setMetaInfo] = useState<{ generatedAt: string; providerUsed: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAgents = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await getAITeamKPIs();
      const hydrated: Agent[] = AGENT_DEFINITIONS.map((def) => {
        const dyn = data[def.id];
        return {
          ...def,
          status: dyn.status,
          kpis: dyn.kpis,
          tasks: dyn.tasks,
          terminalLines: dyn.terminalLines,
          recommendations: dyn.recommendations,
        };
      });
      setAgents(hydrated);
      setMetaInfo({
        generatedAt: data.meta.generatedAt,
        providerUsed: data.meta.providerUsed,
      });
    } catch (err: any) {
      console.error('Error loading AI Team KPIs:', err);
      setError('No se pudieron cargar los datos en tiempo real de la Junta IA.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAgents(false);
  }, [loadAgents]);

  useEffect(() => {
    if (externalPrompt?.agentId) {
      setSelectedId(externalPrompt.agentId);
    }
  }, [externalPrompt]);

  const selectedAgent = agents.find((a) => a.id === selectedId) || agents[0];

  return (
    <div className={cn(!embedded && 'min-h-screen bg-background text-foreground p-4 sm:p-6 md:p-8 max-w-7xl mx-auto')}>
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-border">
          <div>
            <Link
              href="/dashboard/admin"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground mb-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Volver a Rival Command
            </Link>
            <h1 className="text-2xl sm:text-3xl font-heading font-black italic uppercase tracking-tight text-foreground">
              Junta Directiva <span className="text-brand-red">IA</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              5 directivos conectados a las métricas reales de RivalFit en tiempo real.
            </p>
          </div>
          {metaInfo && (
            <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground bg-card border border-border px-3 py-1.5 rounded-lg self-start sm:self-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Actualizado {new Date(metaInfo.generatedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
              <span>· {metaInfo.providerUsed}</span>
            </div>
          )}
        </div>
      )}

      {/* Agent Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 mb-5">
        {AGENT_DEFINITIONS.map((def) => {
          const Icon = def.icon;
          const active = selectedId === def.id;
          const hydrated = agents.find((a) => a.id === def.id);
          const leadKpi = hydrated?.kpis?.[0];

          return (
            <button
              key={def.id}
              type="button"
              onClick={() => setSelectedId(def.id)}
              className={cn(
                'text-left p-3 rounded-xl border transition-all flex flex-col justify-between gap-2',
                active
                  ? 'bg-card border-brand-red/50 border-l-2 border-l-brand-red shadow-sm'
                  : 'bg-card/60 border-border hover:bg-muted/40'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center border shrink-0', def.bgColor, def.borderColor)}>
                    <Icon className={cn('w-3.5 h-3.5', def.textColor)} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                      {def.role}
                    </p>
                    <p className="text-xs font-bold text-foreground truncate">{def.name.split(' ')[0]}</p>
                  </div>
                </div>
              </div>
              <div className="pt-1 border-t border-border/60 flex items-center justify-between text-[10px] font-mono">
                <span className="text-muted-foreground truncate">{leadKpi ? leadKpi.label : 'Cargando'}</span>
                <span className="font-bold text-foreground shrink-0 ml-1">{leadKpi ? leadKpi.value : '…'}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Loading / Error / Workspace */}
      {loading ? (
        <div className="bg-card border border-border rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-brand-red" />
          <p className="text-sm font-bold text-foreground">Sincronizando métricas reales con tu Junta Directiva IA...</p>
          <p className="text-xs text-muted-foreground">Consultando MRR, pruebas activas, retención y soporte en Supabase.</p>
        </div>
      ) : error || !selectedAgent ? (
        <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-foreground">{error || 'Sin datos disponibles'}</p>
          <button
            type="button"
            onClick={() => loadAgents(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-red text-white text-xs font-bold hover:bg-red-600 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reintentar
          </button>
        </div>
      ) : (
        <AgentWorkspace
          agent={selectedAgent}
          onRefreshData={() => loadAgents(true)}
          isRefreshing={refreshing}
          externalPrompt={
            externalPrompt && externalPrompt.agentId === selectedAgent.id
              ? { text: externalPrompt.text, nonce: externalPrompt.nonce }
              : null
          }
        />
      )}
    </div>
  );
}
