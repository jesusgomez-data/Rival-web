import Link from "next/link";
import { getCenterMembers } from "../../member-actions";
import { getCenterDetails } from "../../actions";
import ProgrammingManager from "./ProgrammingManager";
import { Dumbbell, ClipboardList } from "lucide-react";

export default async function ProgrammingPage({
    params,
    searchParams
}: {
    params: Promise<{ id: string }>,
    searchParams: Promise<{ centerId?: string }>
}) {
    const { id } = await params;
    const { centerId } = await searchParams;

    const idToFetch = centerId || id;
    const isSede = !!centerId;

    const [members, details] = await Promise.all([
        getCenterMembers(idToFetch, isSede),
        getCenterDetails(id),
    ]);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                        <ClipboardList className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">Programación 1:1</h1>
                        <p className="text-sm text-muted-foreground mt-0.5">Asigna bloques personalizados y seguimiento individual a cada atleta.</p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5 bg-card border border-border p-1 rounded-xl self-start">
                    <Link
                        href={`/dashboard/gyms/${id}/wods`}
                        className="px-3.5 py-2 rounded-lg text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                    >
                        <Dumbbell className="w-3.5 h-3.5" /> WODs del Box
                    </Link>
                    <span className="px-3.5 py-2 rounded-lg bg-brand-red text-white keep-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <ClipboardList className="w-3.5 h-3.5" /> Programación 1:1
                    </span>
                </div>
            </div>

            <ProgrammingManager
                centerId={id}
                members={members}
                orgDetails={details}
                initialPosts={[]}
            />
        </div>
    );
}
