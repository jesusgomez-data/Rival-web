"use client";

import { useState, useEffect } from "react";
import { Plus, Trash2, Tag, ShoppingBag, Edit2, CreditCard, Banknote, User, Search, Loader2, X, Check, Building2, ChevronDown } from "lucide-react";
import { createProduct, updateProduct, deleteProduct, processStoreSale, getCenterProducts } from "../../store-actions";
import { searchAthletes } from "../../member-actions"; // Added imports

import clsx from "clsx"; // Added clsx

export default function StoreManager({ centerId, initialProducts, centers = [], orgDetails }: any) {
    const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const centerIdParam = searchParams?.get('centerId');
    const [products, setProducts] = useState(initialProducts);
    const [selectedCenterId, setSelectedCenterId] = useState<string | null>(centerIdParam || (centers.length > 0 ? centers[0].id : null));
    const [centerDropdownOpen, setCenterDropdownOpen] = useState(false);
    const isMultiCenter = orgDetails?.is_multi_center;
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null); // For edit mode
    const [isSaving, setIsSaving] = useState(false);

    // Sync state
    useEffect(() => {
        if (!isMultiCenter) {
            setProducts(initialProducts);
            return;
        }

        const fetchByCenter = async () => {
            const idToFetch = selectedCenterId || centerId;
            const isSede = !!selectedCenterId;
            const data = await getCenterProducts(idToFetch, isSede);
            setProducts(data);
        };
        fetchByCenter();
    }, [initialProducts, selectedCenterId, centerId, isMultiCenter]);

    // Sales Modal State
    const [showSalesModal, setShowSalesModal] = useState(false);
    const [selectedProductForSale, setSelectedProductForSale] = useState<any>(null);
    const [salesStep, setSalesStep] = useState(1); // 1: Select Member, 2: Payment
    const [memberSearchQuery, setMemberSearchQuery] = useState("");
    const [memberSearchResults, setMemberSearchResults] = useState<any[]>([]);
    const [isSearchingMember, setIsSearchingMember] = useState(false);
    const [selectedMember, setSelectedMember] = useState<any>(null);
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
    const [isProcessingSale, setIsProcessingSale] = useState(false);

    // Initial state for form reset
    const emptyForm = {
        name: '',
        price: '',
        stock: '',
        category: 'apparel',
        description: ''
    };

    function handleOpenCreate() {
        setEditingProduct(null);
        setShowModal(true);
    }

    function handleOpenEdit(product: any) {
        setEditingProduct(product);
        setShowModal(true);
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setIsSaving(true);
        const formData = new FormData(e.target as HTMLFormElement); // Reads all form fields (name, price, stock, category, description, image)

        let res;
        const finalCenterId = selectedCenterId || centerId;

        if (selectedCenterId) {
            formData.append('center_id', selectedCenterId);
        }

        if (editingProduct) {
            res = await updateProduct(centerId, editingProduct.id, formData);
        } else {
            res = await createProduct(centerId, formData);
        }

        setIsSaving(false);

        if (res.error) {
            window.dispatchEvent(new CustomEvent('center-toast', { detail: { message: res.error, type: 'error' } }));
        } else {
            setShowModal(false);
            setEditingProduct(null);
            // Reload products from state instead of full page reload
            const updated = await (editingProduct
                ? Promise.resolve(products.map((p: any) => p.id === editingProduct.id ? { ...p, ...Object.fromEntries(new FormData(document.querySelector('form') as HTMLFormElement)) } : p))
                : Promise.resolve([...products])
            );
            window.location.reload(); // Kept for now — todo: replace with state refresh
        }
    }

    // Sales Logic
    function handleOpenSale(product: any) {
        setSelectedProductForSale(product);
        setSalesStep(1);
        setSelectedMember(null);
        setMemberSearchQuery("");
        setMemberSearchResults([]);
        setShowSalesModal(true);
    }

    const handleMemberSearch = async (query: string) => {
        setMemberSearchQuery(query);
        if (query.length < 2) {
            setMemberSearchResults([]);
            return;
        }
        setIsSearchingMember(true);
        const results = await searchAthletes(query);
        setMemberSearchResults(results);
        setIsSearchingMember(false);
    };

    async function handleProcessSale() {
        if (!selectedProductForSale) return;
        setIsProcessingSale(true);

        const saleData = {
            product_id: selectedProductForSale.id,
            member_id: selectedMember ? selectedMember.id : null,
            payment_method: paymentMethod
        };

        const res = await processStoreSale(centerId, saleData);

        setIsProcessingSale(false);

        if (res.error) {
            window.dispatchEvent(new CustomEvent('center-toast', { detail: { message: `Error: ${res.error}`, type: 'error' } }));
        } else {
            window.dispatchEvent(new CustomEvent('center-toast', { detail: { message: '✓ Venta procesada correctamente', type: 'success' } }));
            setShowSalesModal(false);
            setProducts((prev: any) => prev.map((p: any) =>
                p.id === selectedProductForSale.id
                    ? { ...p, stock_quantity: p.stock_quantity - 1 }
                    : p
            ));
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("¿Seguro que quieres eliminar este producto?")) return;
        const res = await deleteProduct(centerId, id);
        if (res.success) {
            setProducts(products.filter((p: any) => p.id !== id));
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3 text-muted-foreground text-sm">
                        <ShoppingBag className="w-5 h-5 shrink-0" />
                        <span className="font-bold uppercase tracking-widest text-xs">Productos · Suplementos · Material</span>
                    </div>
                    {isMultiCenter && (
                        <div className="relative mt-2">
                            <button
                                onClick={() => setCenterDropdownOpen(!centerDropdownOpen)}
                                className="flex items-center gap-2 bg-purple-500/10 text-purple-500 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-purple-500/20 hover:bg-purple-500/20 transition-all"
                            >
                                <Building2 className="w-4 h-4" />
                                {centers.find((c: any) => c.id === selectedCenterId)?.name || 'Seleccionar Sede'}
                                <ChevronDown className={`w-3 h-3 transition-transform ${centerDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>

                            {centerDropdownOpen && (
                                <div className="absolute top-full left-0 mt-2 w-56 bg-card border border-border rounded-xl shadow-2xl z-40 overflow-hidden animate-in fade-in zoom-in-95 duration-100">
                                    <div className="p-2 border-b border-border bg-purple-500/5">
                                        <p className="text-[8px] font-black uppercase tracking-[0.2em] text-purple-500/60 ml-2 mb-1">Cambiar Ubicación</p>
                                    </div>
                                    {centers.map((c: any) => (
                                        <button
                                            key={c.id}
                                            onClick={() => {
                                                setSelectedCenterId(c.id);
                                                setCenterDropdownOpen(false);
                                            }}
                                            className={`w-full text-left px-4 py-3 text-[10px] font-black uppercase tracking-widest transition-all hover:bg-muted/50 flex items-center justify-between ${selectedCenterId === c.id ? 'text-purple-500 bg-purple-500/5' : 'text-muted-foreground'}`}
                                        >
                                            <span className="truncate">{c.name}</span>
                                            {selectedCenterId === c.id && <Check className="w-3 h-3" />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <button
                    onClick={handleOpenCreate}
                    className="w-full sm:w-auto bg-brand-red text-white py-3 px-6 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-red-600 transition-all shadow-lg"
                >
                    <Plus className="w-5 h-5" /> Añadir Producto
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                {products.map((product: any) => (
                    <div key={product.id} className="bg-card border border-border rounded-2xl p-4 sm:p-6 relative group overflow-hidden hover:border-brand-red/30 transition-all">
                        <div className="absolute top-4 right-4 z-10 flex gap-2">
                            <button onClick={() => handleOpenEdit(product)} className="p-2 bg-muted text-muted-foreground rounded-lg hover:bg-blue-500/10 hover:text-blue-500 transition-colors">
                                <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleDelete(product.id)} className="p-2 bg-muted text-muted-foreground rounded-lg hover:bg-red-500/10 hover:text-red-500 transition-colors">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="h-40 bg-muted/50 rounded-xl mb-4 flex items-center justify-center relative overflow-hidden border border-border">
                            {product.image_url ? (
                                <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                            ) : (
                                <Tag className="w-12 h-12 text-muted-foreground/30" />
                            )}
                            <div className="absolute bottom-2 right-2 bg-background/80 backdrop-blur-sm border border-border px-2 py-1 rounded text-xs text-foreground font-mono">
                                Stock: {product.stock_quantity}
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="text-foreground font-black italic uppercase text-sm truncate pr-2 tracking-tight">{product.name}</h3>
                                <span className="text-brand-red font-black text-lg shrink-0">€{product.price}</span>
                            </div>
                            <p className="text-muted-foreground text-xs line-clamp-2 h-8 mb-3">{product.description}</p>
                            <span className="inline-block bg-muted border border-border text-muted-foreground text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded">
                                {product.category}
                            </span>
                            <button
                                onClick={() => handleOpenSale(product)}
                                className="w-full mt-4 bg-brand-red text-white py-2 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-red/20"
                            >
                                <ShoppingBag className="w-3 h-3" /> Vender
                            </button>
                        </div>
                    </div>
                ))}

                {products.length === 0 && (
                    <div className="col-span-full py-20 flex flex-col items-center gap-3 border-2 border-dashed border-border rounded-2xl">
                        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-1">
                            <ShoppingBag className="w-7 h-7 text-muted-foreground" />
                        </div>
                        <p className="font-heading font-black italic uppercase text-foreground text-sm tracking-tight">Tienda vacía</p>
                        <p className="text-muted-foreground/60 text-[10px] uppercase tracking-wider max-w-xs text-center">Añade tu primer producto con el botón de arriba.</p>
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md animate-in fade-in zoom-in duration-200">
                        <h3 className="text-lg font-black text-foreground italic uppercase mb-6">{editingProduct ? 'Editar Producto' : 'Nuevo Producto'}</h3>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 ml-1">Nombre del Producto</label>
                                <input
                                    name="name"
                                    required
                                    defaultValue={editingProduct?.name || ''}
                                    className="w-full bg-background border border-border rounded-xl p-3 text-foreground outline-none focus:border-brand-red text-sm"
                                    placeholder="Ej. Camiseta Rival"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 ml-1">Precio (€)</label>
                                    <input
                                        name="price"
                                        type="number"
                                        step="0.01"
                                        required
                                        defaultValue={editingProduct?.price || ''}
                                        className="w-full bg-background border border-border rounded-xl p-3 text-foreground outline-none focus:border-brand-red text-sm"
                                        placeholder="25.00"
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 ml-1">Stock</label>
                                    <input
                                        name="stock"
                                        type="number"
                                        required
                                        defaultValue={editingProduct?.stock_quantity || ''}
                                        className="w-full bg-background border border-border rounded-xl p-3 text-foreground outline-none focus:border-brand-red text-sm"
                                        placeholder="100"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 ml-1">Categoría</label>
                                <select
                                    name="category"
                                    defaultValue={editingProduct?.category || 'apparel'}
                                    className="w-full bg-background border border-border rounded-xl p-3 text-foreground outline-none focus:border-brand-red text-sm appearance-none"
                                >
                                    <option value="apparel">Ropa</option>
                                    <option value="supplements">Suplementos</option>
                                    <option value="gear">Material</option>
                                    <option value="drinks">Bebidas / Comida</option>
                                    <option value="other">Otro</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 ml-1">Descripción</label>
                                <textarea
                                    name="description"
                                    defaultValue={editingProduct?.description || ''}
                                    className="w-full bg-background border border-border rounded-xl p-3 text-foreground outline-none focus:border-brand-red text-sm h-24 resize-none"
                                    placeholder="Detalles del producto..."
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1 ml-1">{editingProduct ? 'Cambiar Imagen (Opcional)' : 'Imagen del Producto'}</label>
                                <input
                                    name="image"
                                    type="file"
                                    accept="image/*"
                                    className="w-full bg-background border border-border rounded-xl p-3 text-foreground outline-none focus:border-brand-red text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-brand-red file:text-white hover:file:bg-red-600"
                                />
                                {editingProduct?.image_url && (
                                    <p className="mt-2 text-[10px] text-muted-foreground">Imagen actual: <a href={editingProduct.image_url} target="_blank" className="text-brand-red underline">Ver</a></p>
                                )}
                            </div>

                            <div className="flex gap-2 mt-6">
                                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-transparent border border-border text-foreground py-3 rounded-xl text-xs font-black uppercase hover:bg-muted/40 transition-colors">Cancelar</button>
                                <button type="submit" disabled={isSaving} className="flex-1 bg-brand-red text-white py-3 rounded-xl text-xs font-black uppercase hover:bg-red-600 disabled:opacity-50 shadow-lg shadow-brand-red/20 transition-colors">{isSaving ? 'Guardando...' : (editingProduct ? 'Guardar Cambios' : 'Crear Producto')}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            {/* Sales Modal */}
            {showSalesModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 w-full max-w-lg animate-in fade-in zoom-in duration-200 shadow-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                <h3 className="text-xl font-black text-white italic uppercase tracking-tighter">Procesar Venta</h3>
                                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">
                                    {selectedProductForSale?.name} — <span className="text-brand-red">€{selectedProductForSale?.price}</span>
                                </p>
                            </div>
                            <button onClick={() => setShowSalesModal(false)} className="p-2 hover:bg-muted rounded-full transition-colors text-muted-foreground">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {salesStep === 1 ? (
                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Vincular a Atleta (Opcional)</label>
                                    <div className="relative">
                                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <input
                                            type="text"
                                            value={memberSearchQuery}
                                            onChange={(e) => handleMemberSearch(e.target.value)}
                                            placeholder="Buscar por nombre o @usuario..."
                                            className="w-full bg-background border border-border rounded-2xl py-3.5 pl-12 pr-4 text-foreground text-sm focus:outline-none focus:border-brand-red transition-all"
                                        />
                                        {isSearchingMember && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-brand-red animate-spin" />}
                                    </div>

                                    {memberSearchResults.length > 0 && (
                                        <div className="mt-2 bg-card border border-border rounded-2xl overflow-hidden divide-y divide-border max-h-48 overflow-y-auto custom-scrollbar">
                                            {memberSearchResults.map((m) => (
                                                <button
                                                    key={m.id}
                                                    onClick={() => {
                                                        setSelectedMember(m);
                                                        setMemberSearchResults([]);
                                                        setMemberSearchQuery(m.full_name || m.username);
                                                        setSalesStep(2);
                                                    }}
                                                    className="w-full flex items-center gap-3 px-4 py-3 hover:bg-brand-red/10 transition-all text-left"
                                                >
                                                    <div className="w-8 h-8 rounded-full overflow-hidden border border-border shrink-0">
                                                        {m.avatar_url ? <img src={m.avatar_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brand-red/10 flex items-center justify-center text-brand-red font-black text-[10px]">{(m.full_name || 'A')[0]}</div>}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-foreground">{m.full_name}</p>
                                                        <p className="text-[9px] text-muted-foreground uppercase font-black">@{m.username}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col gap-3">
                                    <button
                                        onClick={() => setSalesStep(2)}
                                        className="w-full bg-brand-red text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-red/20"
                                    >
                                        Continuar como Venta Anónima <ChevronDown className="w-3 h-3 -rotate-90" />
                                    </button>
                                    <p className="text-[9px] text-center text-muted-foreground uppercase font-bold tracking-widest">Registrar al atleta permite enviarle un recibo y actualizar sus analíticas.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-8">
                                {selectedMember && (
                                    <div className="bg-brand-red/5 border border-brand-red/10 rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl overflow-hidden border border-brand-red/20 shrink-0">
                                                {selectedMember.avatar_url ? <img src={selectedMember.avatar_url} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brand-red/10 flex items-center justify-center text-brand-red font-black text-xs">{(selectedMember.full_name || 'A')[0]}</div>}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-foreground">{selectedMember.full_name}</p>
                                                <p className="text-[9px] text-brand-red font-black uppercase tracking-widest">Atleta Vinculado</p>
                                            </div>
                                        </div>
                                        <button onClick={() => { setSelectedMember(null); setSalesStep(1); }} className="text-[9px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground underline">Cambiar</button>
                                    </div>
                                )}

                                <div className="space-y-4">
                                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">Método de Pago</label>
                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            onClick={() => setPaymentMethod('cash')}
                                            className={clsx(
                                                "flex flex-col items-center gap-3 p-6 rounded-3xl border transition-all",
                                                paymentMethod === 'cash' ? "bg-brand-red/10 border-brand-red text-foreground" : "bg-muted/30 border-border text-muted-foreground hover:border-foreground/20"
                                            )}
                                        >
                                            <Banknote className={clsx("w-8 h-8", paymentMethod === 'cash' ? "text-brand-red" : "text-muted-foreground/30")} />
                                            <span className="text-[10px] font-black uppercase tracking-widest">Efectivo</span>
                                        </button>
                                        <button
                                            onClick={() => setPaymentMethod('card')}
                                            className={clsx(
                                                "flex flex-col items-center gap-3 p-6 rounded-3xl border transition-all",
                                                paymentMethod === 'card' ? "bg-blue-500/10 border-blue-500 text-foreground" : "bg-muted/30 border-border text-muted-foreground hover:border-foreground/20"
                                            )}
                                        >
                                            <CreditCard className={clsx("w-8 h-8", paymentMethod === 'card' ? "text-blue-500" : "text-muted-foreground/30")} />
                                            <span className="text-[10px] font-black uppercase tracking-widest">Tarjeta (POS)</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="flex gap-3 mt-8">
                                    <button onClick={() => setSalesStep(1)} className="flex-1 bg-muted border border-border text-foreground py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-muted/80 transition-colors">Atrás</button>
                                    <button
                                        onClick={handleProcessSale}
                                        disabled={isProcessingSale}
                                        className="flex-[2] bg-brand-red text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-red-600 transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(220,38,38,0.3)]"
                                    >
                                        {isProcessingSale ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingBag className="w-4 h-4" />}
                                        Finalizar Venta — €{selectedProductForSale?.price}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}
