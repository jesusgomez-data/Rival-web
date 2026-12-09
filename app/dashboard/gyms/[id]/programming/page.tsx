import Link from "next/link";
import { getCenterMembers } from "../../member-actions";
import { getCenterDetails } from "../../actions";
import ProgrammingManager from "./ProgrammingManager";
import MonthlyProgramming from "./MonthlyProgramming";
import { Dumbbell, ClipboardList, Sparkles, Calendar } from "lucide-react";

export default async function ProgrammingPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ centerId?: string; tab?: string }>;
}) {
    const { id } = await params;
    const { centerId, tab } = await searchParams;

    const idToFetch = centerId || id;
    const isSede = !!centerId;
    const isMonthly = tab === 'monthly';

    const [members, details] = await Promise.all([
        getCenterMembers(idToFetch, isSede),
        getCenterDetails(id),
    ]);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            {/* Page header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl border shrink-0 ${isMonthly
                        ? 'bg-brand-red/10 border-brand-red/20 text-brand-red'
                        : 'bg-brand-red/10 border-brand-red/20 text-brand-red'
                    }`}>
                        {isMonthly
                            ? <Calendar className="w-6 h-6" />
                            : <ClipboardList className="w-6 h-6" />
                        }
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">
                            {isMonthly ? 'Programación Mensual' : 'Programación 1:1'}
                        </h1>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            {isMonthly
                                ? 'El especialista IA diseña el programa completo del mes para tu box.'
                                : 'Asigna bloques personalizados y seguimiento individual a cada atleta.'}
                        </p>
                    </div>
                </div>

                {/* Tab nav */}
                <div className="flex items-center gap-1 bg-card border border-border p-1 rounded-xl self-start overflow-x-auto">
                    <Link
                        href={`/dashboard/gyms/${id}/wods`}
                        className="px-3 py-2 rounded-lg text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                        <Dumbbell className="w-3.5 h-3.5" /> WODs del Box
                    </Link>
                    <Link
                        href={`/dashboard/gyms/${id}/programming`}
                        className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            !isMonthly
                                ? 'bg-brand-red text-white keep-white'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <ClipboardList className="w-3.5 h-3.5" /> 1:1
                    </Link>
                    <Link
                        href={`/dashboard/gyms/${id}/programming?tab=monthly`}
                        className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                            isMonthly
                                ? 'bg-brand-red text-white keep-white'
                                : 'text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        <Sparkles className="w-3.5 h-3.5" /> Mensual IA
                    </Link>
                </div>
            </div>

            {isMonthly ? (
                <MonthlyProgramming centerId={id} />
            ) : (
                <ProgrammingManager
                    centerId={id}
                    members={members}
                    orgDetails={details}
                    initialPosts={[]}
                />
            )}
        </div>
    );
}
