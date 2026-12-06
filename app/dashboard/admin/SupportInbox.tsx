'use client';

import { useState } from 'react';
import { HelpCircle, Send, Loader2, X, Shield, Trash2, Check } from 'lucide-react';
import { getTicketDetails, sendReply, resolveTicket, deleteSupportTicket } from './support-actions';
import { cn } from '@/lib/utils';

const STATUS_LABELS: Record<string, string> = {
    open: 'Abierto',
    in_progress: 'En curso',
    resolved: 'Resuelto',
};

function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-card border border-border w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl overflow-hidden shadow-2xl">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar ticket"
                    className="absolute top-3.5 right-3.5 text-muted-foreground hover:text-foreground z-10 p-2 rounded-lg hover:bg-muted/60 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
                {children}
            </div>
        </div>
    );
}

export default function SupportInbox({
    tickets,
    onUpdate,
}: {
    tickets: any[];
    onUpdate?: () => void;
}) {
    const [selectedTicket, setSelectedTicket] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [open, setOpen] = useState(false);
    const [loadingChat, setLoadingChat] = useState(false);
    const [replying, setReplying] = useState(false);
    const [confirmResolve, setConfirmResolve] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);

    const openCount = tickets.filter(t => t.status !== 'resolved').length;

    async function handleOpenTicket(ticket: any) {
        setSelectedTicket(ticket);
        setConfirmResolve(false);
        setOpen(true);
        setLoadingChat(true);
        const res = await getTicketDetails(ticket.id);
        if (!res.error) {
            setMessages(res.messages || []);
        }
        setLoadingChat(false);
    }

    async function handleSend(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const input = form.elements.namedItem('content') as HTMLInputElement;
        const msg = input.value.trim();
        if (!msg) return;

        setReplying(true);
        await sendReply(selectedTicket.id, msg, true);

        setMessages(prev => [
            ...prev,
            {
                id: `temp-${Date.now()}`,
                content: msg,
                is_admin_reply: true,
                created_at: new Date().toISOString(),
            },
        ]);
        form.reset();
        setReplying(false);
    }

    async function handleResolve() {
        if (!selectedTicket) return;
        await resolveTicket(selectedTicket.id);
        setConfirmResolve(false);
        if (onUpdate) onUpdate();
        setOpen(false);
    }

    async function handleDeleteTicket(e: React.MouseEvent, ticketId: string) {
        e.stopPropagation();
        try {
            await deleteSupportTicket(ticketId);
            setConfirmDeleteId(null);
            if (onUpdate) onUpdate();
        } catch {
            setFeedback('No se pudo eliminar el ticket');
            setTimeout(() => setFeedback(null), 3000);
        }
    }

    return (
        <div className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col h-full min-h-[340px]">
            <div className="px-4 py-3.5 border-b border-border bg-muted/30 flex items-center justify-between gap-2">
                <h3 className="text-xs font-heading font-black uppercase tracking-wider flex items-center gap-2 text-foreground">
                    <Shield className="w-4 h-4 text-brand-red shrink-0" />
                    Bandeja de Soporte
                </h3>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-muted border border-border text-muted-foreground">
                    {openCount} abierto{openCount !== 1 ? 's' : ''}
                </span>
            </div>

            {feedback && (
                <div className="px-4 py-2 text-xs font-bold text-brand-red bg-brand-red/10 border-b border-brand-red/20">
                    {feedback}
                </div>
            )}

            <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scrollbar">
                {tickets.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-10">
                        <HelpCircle className="w-9 h-9 mb-2.5 opacity-25" />
                        <p className="text-xs font-mono font-bold uppercase tracking-wider">Sin tickets pendientes</p>
                    </div>
                ) : (
                    tickets.map(ticket => (
                        <div
                            key={ticket.id}
                            onClick={() => handleOpenTicket(ticket)}
                            className="p-3.5 rounded-xl bg-muted/25 hover:bg-muted/60 cursor-pointer border border-border/60 hover:border-brand-red/30 transition-all group relative"
                        >
                            <div className="flex justify-between items-center mb-1.5 gap-2">
                                <span
                                    className={cn(
                                        'px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider border',
                                        ticket.status === 'open'
                                            ? 'bg-brand-red/10 text-brand-red border-brand-red/25'
                                            : ticket.status === 'resolved'
                                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                            : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                    )}
                                >
                                    {STATUS_LABELS[ticket.status] || ticket.status}
                                </span>
                                <span className="text-[10px] text-muted-foreground font-mono">
                                    {new Date(ticket.updated_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                                </span>
                            </div>

                            <h4 className="font-bold text-foreground text-sm mb-1 group-hover:text-brand-red transition-colors truncate pr-8">
                                {ticket.subject}
                            </h4>

                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="w-5 h-5 rounded-md bg-muted border border-border flex items-center justify-center text-[9px] font-black text-foreground shrink-0">
                                        {(ticket.user?.full_name || 'U')[0]}
                                    </span>
                                    <span className="truncate">{ticket.user?.full_name || 'Usuario'}</span>
                                </div>

                                {ticket.status === 'resolved' && (
                                    confirmDeleteId === ticket.id ? (
                                        <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                                            <button
                                                type="button"
                                                onClick={(e) => handleDeleteTicket(e, ticket.id)}
                                                className="px-2 py-0.5 rounded bg-brand-red text-white text-[10px] font-bold"
                                            >
                                                Eliminar
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setConfirmDeleteId(null)}
                                                className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-bold"
                                            >
                                                No
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setConfirmDeleteId(ticket.id);
                                            }}
                                            className="p-1.5 hover:bg-brand-red/10 rounded-lg text-muted-foreground hover:text-brand-red transition-colors shrink-0"
                                            title="Eliminar ticket resuelto"
                                            aria-label="Eliminar ticket resuelto"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    )
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            <Modal open={open} onClose={() => setOpen(false)}>
                {selectedTicket && (
                    <>
                        <div className="p-4 border-b border-border bg-muted/30 flex justify-between items-center gap-3 pr-12">
                            <div className="min-w-0">
                                <h3 className="font-bold text-foreground truncate">{selectedTicket.subject}</h3>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                    <span className="capitalize">{selectedTicket.category}</span>
                                    <span>·</span>
                                    <span className="truncate">{selectedTicket.user?.email}</span>
                                </div>
                            </div>
                            {selectedTicket.status !== 'resolved' && (
                                confirmResolve ? (
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={handleResolve}
                                            className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors"
                                        >
                                            <Check className="w-3.5 h-3.5" /> Confirmar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConfirmResolve(false)}
                                            className="px-2 py-1.5 rounded-lg bg-muted text-muted-foreground text-xs font-bold"
                                        >
                                            Cancelar
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setConfirmResolve(true)}
                                        className="bg-muted hover:bg-emerald-500/15 text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 border border-border px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shrink-0"
                                    >
                                        Marcar resuelto
                                    </button>
                                )
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-3.5 bg-background/50">
                            {loadingChat ? (
                                <div className="flex justify-center p-8">
                                    <Loader2 className="w-6 h-6 animate-spin text-brand-red" />
                                </div>
                            ) : (
                                messages.map((msg, idx) => (
                                    <div
                                        key={idx}
                                        className={cn(
                                            'flex gap-3 max-w-[85%]',
                                            msg.is_admin_reply ? 'ml-auto flex-row-reverse' : ''
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border',
                                                msg.is_admin_reply
                                                    ? 'bg-brand-red text-white border-brand-red'
                                                    : 'bg-muted text-foreground border-border'
                                            )}
                                        >
                                            {msg.is_admin_reply ? (
                                                <Shield className="w-4 h-4" />
                                            ) : (
                                                <span className="font-bold text-xs">{(selectedTicket.user?.full_name || 'U')[0]}</span>
                                            )}
                                        </div>
                                        <div
                                            className={cn(
                                                'p-3 rounded-xl text-sm leading-relaxed border',
                                                msg.is_admin_reply
                                                    ? 'bg-brand-red/10 text-foreground border-brand-red/25 font-medium'
                                                    : 'bg-card text-foreground border-border'
                                            )}
                                        >
                                            {msg.content}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-4 border-t border-border bg-muted/20">
                            <form onSubmit={handleSend} className="relative">
                                <input
                                    name="content"
                                    autoComplete="off"
                                    placeholder="Escribe una respuesta oficial..."
                                    className="w-full bg-card border border-border rounded-xl pl-4 pr-12 py-3 text-sm text-foreground focus:border-brand-red outline-none transition-colors placeholder:text-muted-foreground"
                                />
                                <button
                                    disabled={replying}
                                    type="submit"
                                    aria-label="Enviar respuesta"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-brand-red text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50"
                                >
                                    {replying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                </button>
                            </form>
                        </div>
                    </>
                )}
            </Modal>
        </div>
    );
}
