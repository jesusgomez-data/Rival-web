import { redirect } from "next/navigation";
import { getMembershipPlans } from "../../management-actions";
import { getCoupons } from "../../coupon-actions";
import MembershipManager from "./MembershipManager";
import CouponManager from "./CouponManager";
import { CreditCard } from "lucide-react";
import { verifyCenterPageAccess } from "../PlanGateNotice";

export default async function MembershipsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const access = await verifyCenterPageAccess(id, { adminOnly: true });
    if (!access.allowed) {
        redirect(`/dashboard/gyms/${id}`);
    }

    const [plans, coupons] = await Promise.all([
        getMembershipPlans(id),
        getCoupons(id),
    ]);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <CreditCard className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">
                        Membresías y Tarifas
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Configura las cuotas, planes mensuales y bonos de tu centro.
                    </p>
                </div>
            </div>

            <MembershipManager centerId={id} initialPlans={plans} />

            <CouponManager centerId={id} initialCoupons={coupons} />
        </div>
    );
}
