import { redirect } from "next/navigation";
import { getCenterMembersForComms, getAnnouncementHistory } from "../../management-actions";
import { getCenterDetails } from "../../actions";
import CommunicationsManager from "./CommunicationsManager";
import { Megaphone } from "lucide-react";
import { verifyCenterPageAccess, PlanGateNotice } from "../PlanGateNotice";

export default async function CommunicationsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const access = await verifyCenterPageAccess(id, { requiredTier: 'starter', adminOnly: true });
    if (!access.allowed) {
        if (access.reason === 'upgrade_required') {
            return <PlanGateNotice orgId={id} requiredTier="starter" featureLabel="Comunicados Masivos" />;
        }
        redirect(`/dashboard/gyms/${id}`);
    }

    const [commsData, history, details] = await Promise.all([
        getCenterMembersForComms(id),
        getAnnouncementHistory(id),
        getCenterDetails(id),
    ]);

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <Megaphone className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-black text-foreground italic uppercase">
                        Comunicados
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Envía avisos y notificaciones segmentadas a los atletas de tu centro.
                    </p>
                </div>
            </div>

            <CommunicationsManager
                centerId={id}
                centerName={details?.name || 'Centro'}
                membersData={commsData}
                initialHistory={history}
            />
        </div>
    );
}
