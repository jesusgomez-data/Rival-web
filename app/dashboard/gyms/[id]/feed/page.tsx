import { redirect } from "next/navigation";
import { getCenterPosts } from "../../management-actions";
import FeedManager from "./FeedManager";
import ProfessionalVideoManager from "./ProfessionalVideoManager";
import { Video, Send } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import { isProfessional } from "@/lib/professional-types";
import { verifyCenterPageAccess } from "../PlanGateNotice";

export default async function FeedPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const access = await verifyCenterPageAccess(id, {});
    if (!access.allowed) {
        redirect(`/dashboard/gyms/${id}`);
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const posts = await getCenterPosts(id, true);
    const professional = isProfessional(access.org?.center_type);

    if (professional) {
        return (
            <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
                <div className="flex items-start gap-4 border-b border-border pb-6">
                    <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                        <Video className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">Contenido Exclusivo</h1>
                        <p className="text-sm text-muted-foreground mt-0.5">Vídeos y material para tus clientes.</p>
                    </div>
                </div>
                <ProfessionalVideoManager centerId={id} initialPosts={posts} currentUserId={user?.id} />
            </div>
        );
    }

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <Send className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-heading font-black text-foreground italic uppercase">Muro Social</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Publica novedades, fotos y vídeos para la comunidad de tu centro.</p>
                </div>
            </div>
            <FeedManager centerId={id} initialPosts={posts} currentUserId={user?.id} />
        </div>
    );
}
