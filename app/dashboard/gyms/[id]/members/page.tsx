import { Suspense } from "react";
import { getCenterMembers, getMembershipPlans } from "../../management-actions";
import { getCenterDetails, getOrganizationCenters } from "../../actions";
import MembersManager from "./MembersManager";
import PTMembersManager from "./PTMembersManager";
import { Users, Loader2 } from "lucide-react";

export default async function MembersPage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>,
    searchParams: Promise<{ centerId?: string }>
}) {
    const { id }       = await params;
    const { centerId } = await searchParams;

    const idToFetch = centerId || id;
    const isSede    = !!centerId;

    const [members, plans, details, centers] = await Promise.all([
        getCenterMembers(idToFetch, isSede),
        getMembershipPlans(id),
        getCenterDetails(id),
        getOrganizationCenters(id)
    ]);

    const isPT = details?.center_type === 'personal_trainer';

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <Users className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">
                        {isPT ? 'Mis Clientes' : 'Gestión de Atletas'}
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        {isPT ? 'Gestiona tus clientes, planes y progreso de cada uno.' : 'Base de socios, altas, cuotas y estado de membresías.'}
                    </p>
                </div>
            </div>

            <Suspense fallback={
                <div className="flex flex-col items-center justify-center p-20 bg-brand-gray/50 rounded-3xl border border-white/5 animate-pulse">
                    <Loader2 className="w-10 h-10 text-brand-red animate-spin mb-4" />
                    <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Cargando clientes...</p>
                </div>
            }>
                {isPT
                    ? <PTMembersManager
                        centerId={id}
                        initialMembers={members}
                        plans={plans}
                        orgDetails={details}
                    />
                    : <MembersManager
                        centerId={id}
                        initialMembers={members}
                        plans={plans}
                        centers={centers}
                        orgDetails={details}
                    />
                }
            </Suspense>
        </div>
    );
}
