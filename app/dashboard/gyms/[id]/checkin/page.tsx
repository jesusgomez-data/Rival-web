import { getTodayClasses, getCheckinStats, getOrgMembersForCheckin } from "../../management-actions";
import CheckinManager from "./CheckinManager";
import { ScanLine } from "lucide-react";

export default async function CheckinPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const [todayClasses, stats, members] = await Promise.all([
        getTodayClasses(id),
        getCheckinStats(id),
        getOrgMembersForCheckin(id),
    ]);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <ScanLine className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-black text-foreground italic uppercase">Check-in</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Registro de asistencia por clase y control QR en recepción.</p>
                </div>
            </div>

            <CheckinManager
                centerId={id}
                initialClasses={todayClasses}
                stats={stats}
                members={members}
            />
        </div>
    );
}
