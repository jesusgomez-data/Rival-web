import TeamChat from "../TeamChat";

export default async function CenterChatPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;

    return (
        <div className="px-2 py-4 sm:p-6 animate-fade-in">
            <TeamChat centerId={id} standalone className="h-[calc(100vh-140px)] min-h-[540px]" />
        </div>
    );
}
