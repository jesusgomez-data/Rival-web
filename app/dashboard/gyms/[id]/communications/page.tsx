import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCenterMembersForComms, getAnnouncementHistory } from "../../management-actions";
import { getCenterDetails } from "../../actions";
import CommunicationsManager from "./CommunicationsManager";
import { Megaphone, Loader2 } from "lucide-react";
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
        <div className="space-y-6 md:space-y-8 animate-fade-in">
            <div className="flex items-start gap-4 mb-6 md:mb-8 border-b border-white/5 pb-6 md:pb-8">
                <div className="p-3 bg-brand-red/10 rounded-2xl border border-brand-red/20 text-brand-red shrink-0">
                    <Megaphone className="w-6 h-6 md:w-8 md:h-8" />
                </div>
                <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-black text-white italic uppercase">Comunicaciones</h1>
                    <p className="text-sm md:text-base text-gray-400">Envía anuncios y mensajes masivos a tus miembros.</p>
                </div>
            </div>

            <Suspense fallback={
                <div className="flex flex-col items-center justify-center p-20 bg-brand-gray/50 rounded-3xl border border-white/5 animate-pulse">
                    <Loader2 className="w-10 h-10 text-brand-red animate-spin mb-4" />
                    <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Cargando comunicaciones...</p>
                </div>
            }>
                <CommunicationsManager
                    centerId={id}
                    centerName={details?.name || 'Centro'}
                    membersData={commsData}
                    initialHistory={history}
                />
            </Suspense>
        </div>
    );
}
