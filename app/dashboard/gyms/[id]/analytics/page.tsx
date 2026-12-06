import { redirect } from "next/navigation";
import { getAdvancedAnalytics, getDashboardMetrics } from "../../management-actions";
import { getCenterDetails } from "../../actions";
import AnalyticsManager from "./AnalyticsManager";
import { BarChart2 } from "lucide-react";
import { verifyCenterPageAccess, PlanGateNotice } from "../PlanGateNotice";

export default async function AnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const access = await verifyCenterPageAccess(id, { requiredTier: 'pro', adminOnly: true });
    if (!access.allowed) {
        if (access.reason === 'upgrade_required') {
            return <PlanGateNotice orgId={id} requiredTier="pro" featureLabel="Radar de Retención y Analytics" />;
        }
        redirect(`/dashboard/gyms/${id}`);
    }

    const [analytics, metrics, details] = await Promise.all([
        getAdvancedAnalytics(id),
        getDashboardMetrics(id),
        getCenterDetails(id),
    ]);

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <BarChart2 className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-black text-foreground italic uppercase">
                        Radar & Métricas
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Métricas reales de retención, ingresos, socios y asistencia de tu centro.
                    </p>
                </div>
            </div>

            <AnalyticsManager
                centerId={id}
                analytics={analytics}
                metrics={metrics}
                centerName={details?.name || 'Centro'}
            />
        </div>
    );
}
