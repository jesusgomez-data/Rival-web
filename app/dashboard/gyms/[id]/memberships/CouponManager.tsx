"use client";

import { useState, useTransition } from "react";
import { Tag, Plus, Trash2, ToggleLeft, ToggleRight, Copy, Check } from "lucide-react";
import { createCoupon, deleteCoupon, toggleCoupon } from "../../coupon-actions";
import type { Coupon } from "../../coupon-actions";

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false);
    const handleCopy = () => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };
    return (
        <button type="button" onClick={handleCopy} className="text-muted-foreground hover:text-foreground transition-colors">
            {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
    );
}

export default function CouponManager({ centerId, initialCoupons }: { centerId: string; initialCoupons: Coupon[] }) {
    const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
    const [showForm, setShowForm] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState('');

    const [form, setForm] = useState({
        code: '',
        discount_type: 'percent' as 'percent' | 'fixed',
        discount_value: '',
        max_uses: '',
        expires_at: '',
    });

    const handleCreate = () => {
        setError('');
        startTransition(async () => {
            const result = await createCoupon(centerId, {
                code: form.code,
                discount_type: form.discount_type,
                discount_value: parseFloat(form.discount_value) || 0,
                max_uses: form.max_uses ? parseInt(form.max_uses) : null,
                expires_at: form.expires_at || null,
            });
            if ('error' in result && result.error) {
                setError(result.error);
            } else {
                setShowForm(false);
                setForm({ code: '', discount_type: 'percent', discount_value: '', max_uses: '', expires_at: '' });
                // Optimistic: re-fetch by reloading page or update local state
                window.location.reload();
            }
        });
    };

    const handleDelete = (couponId: string) => {
        startTransition(async () => {
            await deleteCoupon(centerId, couponId);
            setCoupons(prev => prev.filter(c => c.id !== couponId));
        });
    };

    const handleToggle = (coupon: Coupon) => {
        startTransition(async () => {
            await toggleCoupon(centerId, coupon.id, !coupon.is_active);
            setCoupons(prev => prev.map(c => c.id === coupon.id ? { ...c, is_active: !c.is_active } : c));
        });
    };

    const isExpired = (c: Coupon) => !!c.expires_at && new Date(c.expires_at) < new Date();
    const isExhausted = (c: Coupon) => c.max_uses !== null && c.uses_count >= c.max_uses;

    return (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-brand-red/10 rounded-xl border border-brand-red/20 text-brand-red">
                        <Tag className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-black text-foreground uppercase tracking-wider">Cupones de Descuento</h3>
                        <p className="text-xs text-muted-foreground">{coupons.length} cupón{coupons.length !== 1 ? 'es' : ''}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={() => setShowForm(!showForm)}
                    className="flex items-center gap-2 bg-brand-red text-white px-3 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-brand-red/90 transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    Nuevo
                </button>
            </div>

            {/* Create Form */}
            {showForm && (
                <div className="p-5 border-b border-border bg-muted/20 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Código</label>
                            <input
                                type="text"
                                placeholder="VERANO20"
                                value={form.code}
                                onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm font-mono font-bold text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-brand-red"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Tipo</label>
                            <select
                                value={form.discount_type}
                                onChange={e => setForm(f => ({ ...f, discount_type: e.target.value as 'percent' | 'fixed' }))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand-red"
                            >
                                <option value="percent">Porcentaje (%)</option>
                                <option value="fixed">Importe fijo (€)</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                Descuento {form.discount_type === 'percent' ? '(%)' : '(€)'}
                            </label>
                            <input
                                type="number"
                                placeholder={form.discount_type === 'percent' ? '20' : '10.00'}
                                min="0"
                                max={form.discount_type === 'percent' ? '100' : undefined}
                                step={form.discount_type === 'percent' ? '1' : '0.01'}
                                value={form.discount_value}
                                onChange={e => setForm(f => ({ ...f, discount_value: e.target.value }))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand-red"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Usos máximos</label>
                            <input
                                type="number"
                                placeholder="Sin límite"
                                min="1"
                                value={form.max_uses}
                                onChange={e => setForm(f => ({ ...f, max_uses: e.target.value }))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand-red"
                            />
                        </div>
                        <div className="space-y-1.5 sm:col-span-2">
                            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Fecha de expiración</label>
                            <input
                                type="date"
                                value={form.expires_at}
                                onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-brand-red"
                            />
                        </div>
                    </div>

                    {error && <p className="text-xs text-red-400 font-semibold">{error}</p>}

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={handleCreate}
                            disabled={isPending || !form.code || !form.discount_value}
                            className="bg-brand-red text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-brand-red/90 disabled:opacity-50 transition-colors"
                        >
                            {isPending ? 'Guardando…' : 'Crear cupón'}
                        </button>
                        <button
                            type="button"
                            onClick={() => { setShowForm(false); setError(''); }}
                            className="bg-muted text-foreground px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-muted/80 transition-colors"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            )}

            {/* Coupon List */}
            {coupons.length === 0 ? (
                <div className="p-10 text-center text-sm text-muted-foreground">
                    No hay cupones creados aún. Crea uno para ofrecer descuentos en tus planes.
                </div>
            ) : (
                <div className="divide-y divide-border">
                    {coupons.map(coupon => {
                        const expired = isExpired(coupon);
                        const exhausted = isExhausted(coupon);
                        const inactive = !coupon.is_active || expired || exhausted;
                        return (
                            <div key={coupon.id} className={`flex items-center gap-3 p-4 ${inactive ? 'opacity-60' : ''}`}>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-mono font-black text-sm text-foreground tracking-wider">{coupon.code}</span>
                                        <CopyButton text={coupon.code} />
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                                            expired ? 'bg-red-500/10 text-red-400' :
                                            exhausted ? 'bg-muted text-muted-foreground' :
                                            coupon.is_active ? 'bg-green-500/10 text-green-400' :
                                            'bg-muted text-muted-foreground'
                                        }`}>
                                            {expired ? 'Expirado' : exhausted ? 'Agotado' : coupon.is_active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 mt-1">
                                        <span className="text-xs text-muted-foreground">
                                            {coupon.discount_type === 'percent'
                                                ? <span className="text-brand-red font-bold">{coupon.discount_value}% dto.</span>
                                                : <span className="text-brand-red font-bold">-{coupon.discount_value}€</span>
                                            }
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            {coupon.uses_count} uso{coupon.uses_count !== 1 ? 's' : ''}
                                            {coupon.max_uses !== null ? ` / ${coupon.max_uses}` : ''}
                                        </span>
                                        {coupon.expires_at && (
                                            <span className="text-xs text-muted-foreground">
                                                Expira: {new Date(coupon.expires_at).toLocaleDateString('es-ES')}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                    {!expired && !exhausted && (
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(coupon)}
                                            disabled={isPending}
                                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                                            title={coupon.is_active ? 'Desactivar' : 'Activar'}
                                        >
                                            {coupon.is_active
                                                ? <ToggleRight className="w-4 h-4 text-green-400" />
                                                : <ToggleLeft className="w-4 h-4" />
                                            }
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(coupon.id)}
                                        disabled={isPending}
                                        className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
                                        title="Eliminar"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
