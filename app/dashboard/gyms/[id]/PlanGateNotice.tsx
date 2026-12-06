import Link from 'next/link';
import { Lock, ArrowUpRight, ArrowLeft } from 'lucide-react';
import { createClient } from '@/utils/supabase/server';
import { getCenterPlanConfig } from '@/lib/plan-permissions';

const TIER_RANK: Record<string, number> = {
  free: 0,
  starter: 1,
  pro: 2,
  elite: 3,
  enterprise: 4,
};

export async function verifyCenterPageAccess(
  orgId: string,
  options: { requiredTier?: 'starter' | 'pro' | 'elite'; adminOnly?: boolean }
) {
  const supabase = await createClient();
  const [orgRes, authRes] = await Promise.all([
    supabase.from('organizations').select('id, name, owner_id, head_coach_id, plan, center_type').eq('id', orgId).single(),
    supabase.auth.getUser(),
  ]);

  const org = orgRes.data;
  const user = authRes.data?.user;
  if (!org || !user) return { allowed: false as const, reason: 'unauthorized' as const };

  const isOwner = org.owner_id === user.id;
  const isHeadCoach = org.head_coach_id === user.id;
  let role = isOwner ? 'owner' : isHeadCoach ? 'head_coach' : 'coach';
  if (!isOwner && !isHeadCoach) {
    const { data: roleRow } = await supabase
      .from('center_roles')
      .select('role')
      .eq('organization_id', orgId)
      .eq('user_id', user.id)
      .maybeSingle();
    if (!roleRow) return { allowed: false as const, reason: 'unauthorized' as const };
    role = roleRow.role;
  }

  const isAdmin = role === 'owner' || role === 'head_coach';
  if (options.adminOnly && !isAdmin) {
    return { allowed: false as const, reason: 'forbidden_role' as const };
  }

  if (options.requiredTier) {
    const planConfig = getCenterPlanConfig(org.plan);
    const currentRank = TIER_RANK[planConfig.id] ?? 0;
    const neededRank = TIER_RANK[options.requiredTier] ?? 0;
    if (currentRank < neededRank) {
      return {
        allowed: false as const,
        reason: 'upgrade_required' as const,
        requiredTier: options.requiredTier,
        currentPlanName: planConfig.name,
      };
    }
  }

  return { allowed: true as const, org, isAdmin, role };
}

export function PlanGateNotice({
  orgId,
  requiredTier,
  featureLabel,
}: {
  orgId: string;
  requiredTier: 'starter' | 'pro' | 'elite';
  featureLabel: string;
}) {
  const tierName = requiredTier === 'starter' ? 'Starter' : requiredTier === 'pro' ? 'Pro' : 'Elite';
  return (
    <div className="min-h-[65vh] flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-card border border-border rounded-3xl p-8 space-y-6 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-brand-red/10 border border-brand-red/30 flex items-center justify-center mx-auto text-brand-red">
          <Lock className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="inline-block text-[10px] font-mono font-black uppercase text-brand-red bg-brand-red/10 px-2.5 py-1 rounded border border-brand-red/20">
            Exclusivo Plan {tierName} o superior
          </span>
          <h2 className="text-2xl font-heading font-black italic uppercase text-foreground">
            {featureLabel}
          </h2>
          <p className="text-sm text-muted-foreground">
            Actualiza el plan de tu centro para desbloquear {featureLabel.toLowerCase()} y todas las herramientas avanzadas.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Link
            href={`/dashboard/gyms/${orgId}/settings/billing`}
            className="w-full py-3.5 px-5 rounded-xl bg-brand-red text-white keep-white font-black uppercase tracking-widest text-xs flex items-center justify-center gap-2 hover:bg-red-600 transition-colors"
          >
            Ver Planes y Mejorar <ArrowUpRight className="w-4 h-4" />
          </Link>
          <Link
            href={`/dashboard/gyms/${orgId}`}
            className="w-full py-3 px-5 rounded-xl border border-border text-muted-foreground hover:text-foreground font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al Resumen
          </Link>
        </div>
      </div>
    </div>
  );
}
