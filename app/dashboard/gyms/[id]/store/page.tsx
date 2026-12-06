import { redirect } from "next/navigation";
import { getCenterProducts } from "../../management-actions";
import { getCenterDetails, getOrganizationCenters } from "../../actions";
import StoreManager from "./StoreManager";
import { ShoppingBag } from "lucide-react";
import { verifyCenterPageAccess, PlanGateNotice } from "../PlanGateNotice";

export default async function StorePage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>,
    searchParams: Promise<{ centerId?: string }>
}) {
    const { id } = await params;
    const { centerId } = await searchParams;

    const access = await verifyCenterPageAccess(id, { requiredTier: 'starter' });
    if (!access.allowed) {
        if (access.reason === 'upgrade_required') {
            return <PlanGateNotice orgId={id} requiredTier="starter" featureLabel="Tienda del Centro" />;
        }
        redirect(`/dashboard/gyms/${id}`);
    }

    const idToFetch = centerId || id;
    const isSede = !!centerId;

    const [products, details, centers] = await Promise.all([
        getCenterProducts(idToFetch, isSede),
        getCenterDetails(id),
        getOrganizationCenters(id)
    ]);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <ShoppingBag className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">Tienda del Centro</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Gestiona productos, inventario y ventas presenciales de tu box.</p>
                </div>
            </div>

            <StoreManager
                centerId={id}
                initialProducts={products}
                centers={centers}
                orgDetails={details}
            />
        </div>
    );
}
