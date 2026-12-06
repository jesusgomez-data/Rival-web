import { getCenterClasses } from "../../management-actions";
import { getCenterTeam, getCenterDetails, getOrganizationCenters } from "../../actions";
import { checkStaffRole } from "../../team-actions";
import ScheduleManager from "./ScheduleManager";
import ProfessionalAgenda from "./ProfessionalAgenda";
import { isProfessional } from "@/lib/professional-types";
import { Calendar } from "lucide-react";

export default async function SchedulePage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    const [{ role }, details] = await Promise.all([
        checkStaffRole(id),
        getCenterDetails(id),
    ]);

    if (isProfessional(details?.center_type)) {
        return (
            <div className="flex flex-col h-[calc(100vh-64px)] animate-fade-in">
                <div className="shrink-0 flex items-start gap-4 px-4 pt-4 pb-3 border-b border-border">
                    <div className="p-2.5 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                        <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-heading font-black text-foreground italic uppercase">Agenda de Citas</h1>
                        <p className="text-xs text-muted-foreground">Citas confirmadas de clientes. Las pendientes aparecen en Reservas.</p>
                    </div>
                </div>
                <div className="flex-1 overflow-hidden">
                    <ProfessionalAgenda professionalId={id} />
                </div>
            </div>
        );
    }

    const [classes, coaches, centers] = await Promise.all([
        getCenterClasses(id),
        getCenterTeam(id),
        getOrganizationCenters(id),
    ]);

    return (
        <div className="px-2 py-4 sm:p-6 space-y-6 animate-fade-in">
            <div className="flex items-start gap-4 border-b border-border pb-6">
                <div className="p-3 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red shrink-0">
                    <Calendar className="w-6 h-6" />
                </div>
                <div>
                    <h1 className="text-2xl md:text-3xl font-heading font-black text-foreground italic uppercase">Horario de Clases</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">Gestiona horarios, coaches asignados y aforo de cada sesión.</p>
                </div>
            </div>

            <ScheduleManager
                centerId={id}
                initialClasses={classes}
                coaches={coaches}
                userRole={role}
                centers={centers}
                organizationDetails={details}
            />
        </div>
    );
}
