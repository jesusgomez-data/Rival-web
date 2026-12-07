import Link from "next/link";
import { getCenterPosts, getPublicCenter } from "../../management-actions";
import { checkStaffRole } from "../../team-actions";
import WodManager from "./WodManager";
import { Dumbbell, ClipboardList, CalendarDays, Tv2 } from "lucide-react";

export default async function WodsPage({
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

    const [posts, center, { role }] = await Promise.all([
        getCenterPosts(idToFetch, true, isSede),
        getPublicCenter(id),
        checkStaffRole(id)
    ]);

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const todayWods = posts.filter((p: any) => {
        const d = new Date(p.scheduled_for || p.created_at);
        return d.toISOString().slice(0, 10) === todayStr;
    });
    const upcomingWods = posts.filter((p: any) => new Date(p.scheduled_for) > now);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                        <Dumbbell className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">Programación de Entrenamientos</h1>
                        <p className="text-sm text-muted-foreground mt-0.5">Publica y gestiona los WODs diarios de tu box. Aparecen en el feed de tus atletas y en Box TV.</p>
                    </div>
                </div>
                <div className="flex items-center gap-1.5 bg-card border border-border p-1 rounded-xl self-start">
                    <span className="px-3.5 py-2 rounded-lg bg-brand-red text-white keep-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Dumbbell className="w-3.5 h-3.5" /> WODs del Box
                    </span>
                    <Link
                        href={`/dashboard/gyms/${id}/programming`}
                        className="px-3.5 py-2 rounded-lg text-muted-foreground hover:text-foreground text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                    >
                        <ClipboardList className="w-3.5 h-3.5" /> Programación 1:1
                    </Link>
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-card border border-border rounded-xl p-3 sm:p-4 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center shrink-0">
                        <Dumbbell className="w-4 h-4 text-brand-red" />
                    </div>
                    <div>
                        <p className="text-xl font-black text-foreground">{todayWods.length}</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest leading-none">Hoy</p>
                    </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-3 sm:p-4 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                        <CalendarDays className="w-4 h-4 text-orange-400" />
                    </div>
                    <div>
                        <p className="text-xl font-black text-foreground">{upcomingWods.length}</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest leading-none">Programados</p>
                    </div>
                </div>
                <Link href={`/dashboard/gyms/${id}/tv`} className="bg-card border border-border rounded-xl p-3 sm:p-4 flex items-center gap-3 hover:border-brand-red/30 hover:bg-brand-red/[0.02] transition-all group">
                    <div className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 group-hover:bg-brand-red/10 group-hover:border-brand-red/20 transition-all">
                        <Tv2 className="w-4 h-4 text-muted-foreground group-hover:text-brand-red transition-colors" />
                    </div>
                    <div>
                        <p className="text-xs font-black text-foreground uppercase italic group-hover:text-brand-red transition-colors">Box TV</p>
                        <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest leading-none">Ver pantalla</p>
                    </div>
                </Link>
            </div>

            <WodManager centerId={id} initialPosts={posts} center={center} userRole={role} />
        </div>
    );
}
