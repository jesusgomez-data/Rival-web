import { redirect } from "next/navigation";
import { verifyCenterPageAccess } from "../PlanGateNotice";
import { isProfessional } from "@/lib/professional-types";
import CenterDocsClient from "./CenterDocsClient";

export default async function CenterDocsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    const access = await verifyCenterPageAccess(id, {});
    if (!access.allowed) {
        redirect(`/dashboard/gyms/${id}`);
    }

    const professional = isProfessional(access.org?.center_type);

    return (
        <CenterDocsClient
            orgId={id}
            orgName={access.org?.name || "Tu Centro"}
            isProfessional={professional}
        />
    );
}
