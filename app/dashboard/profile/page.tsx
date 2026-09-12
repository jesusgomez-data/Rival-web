"use client";

import { useEffect, useState, useRef } from "react";
import { deleteProfile } from "../training/actions";
import { getUpcomingTrial } from "../gyms/trial-booking-actions";

import { createClient } from "@/utils/supabase/client";
import { User, Camera, Save, Loader2, Mail, Hash, MapPin, Trophy, Dumbbell, Swords, Award, ExternalLink, TrendingUp, Building2, Smile, Edit2, Move, Check, X, Calendar, LayoutGrid, Settings, Trash2, Lock, AlertTriangle, Globe, UserCircle2, HeartHandshake } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCombatStats } from "../explore/duel-actions";
import { getUserOrganizations } from "../gyms/actions";
import UserMediaGallery from "../UserMediaGallery";
import EmojiPicker, { Theme, EmojiClickData } from 'emoji-picker-react';
import { useStories } from "../stories/StoryContext";
import StoryBar from "../stories/StoryBar";
import { createStory } from "../stories/actions";
import { Plus, Brain } from "lucide-react";
import { clsx } from "clsx";
import SkillTree from "./SkillTree";
import HealthHub from "./HealthHub";
import AthleteCard from "@/components/AthleteCard";
import { getAthleteCardStats } from "../wellness-actions";
import { getUserBadges, getUserGear, addGearItem, toggleGearActive, deleteGearItem, checkAndAwardBadges, seedDemoGear } from "./badge-actions";
import FitnessPassportHeader from "./FitnessPassportHeader";
import PersonalRecordsGrid from "./PersonalRecordsGrid";
import CompetitionsTimeline from "./CompetitionsTimeline";
import LinkedProfessionalsCard from "./LinkedProfessionalsCard";
import GymPassportStamps from "./GymPassportStamps";
import { getAthleteIdentityData } from "./identity-actions";

export default function ProfilePage() {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadingCover, setUploadingCover] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; msg: string } | null>(null);
    const [deleteModal, setDeleteModal] = useState(false);
    const [identityTab, setIdentityTab] = useState<'identity' | 'prs' | 'competitions' | 'stats' | 'settings'>('identity');
    const [identityData, setIdentityData] = useState<{
        prs: any[];
        competitions: any[];
        gymStamps: any[];
        linkedProfessionals: any[];
        profileData: any;
    }>({
        prs: [],
        competitions: [],
        gymStamps: [],
        linkedProfessionals: [],
        profileData: { sports_modalities: ['Hyrox', 'CrossFit', 'Running'], athlete_level: 'Rx', primary_discipline: 'Functional Fitness' }
    });

    const showToast = (type: 'success' | 'error' | 'info', msg: string) => {
        setToast({ type, msg });
        setTimeout(() => setToast(null), 4000);
    };
    const [formData, setFormData] = useState({
        full_name: "",
        username: "",
        bio: "",
        main_sport: "",
        gym_home: "",
        location: "",
        website: "",
        gender: "",
        birth_date: "",
        privacy_setting: "public",
        birth_date_public: true,
    });
    const [combatStats, setCombatStats] = useState<any>({ wins: 0, losses: 0, draws: 0, total: 0 });
    const [workouts, setWorkouts] = useState<any[]>([]);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [hasOrgs, setHasOrgs] = useState(false);
    const [isRepositioning, setIsRepositioning] = useState(false);
    const [coverPosition, setCoverPosition] = useState(50);
    const [isDragging, setIsDragging] = useState(false);
    const [startY, setStartY] = useState(0);
    const [startPos, setStartPos] = useState(50);


    // Featured RMs State
    const [featuredRms, setFeaturedRms] = useState<any[]>([]);
    const [newRm, setNewRm] = useState({ exercise: 'Snatch', weight: '', unit: 'kg' });
    // Auto-PRs: best weight per exercise from workout_sets (auto-updated when training)
    const [autoRecords, setAutoRecords] = useState<{ exercise: string; weight: number; date: string }[]>([]);

    // New state for upcoming trial reminder
    const [upcomingTrial, setUpcomingTrial] = useState<any>(null);
    const [athleteStats, setAthleteStats] = useState<any>(null);

    // Badges & Gear
    const [userBadges, setUserBadges] = useState<any[]>([]);
    const [userGear, setUserGear] = useState<any[]>([]);
    const [gearForm, setGearForm] = useState({ name: "", brand: "", model: "", category: "Calzado" });
    const [showAddGear, setShowAddGear] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const fileInputCoverRef = useRef<HTMLInputElement>(null);
    const supabase = createClient();
    const router = useRouter();

    const handleAddGear = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!gearForm.name || !gearForm.brand) {
            showToast('error', 'Nombre y Marca son obligatorios');
            return;
        }
        setSaving(true);
        try {
            const res = await addGearItem(gearForm);
            if (res.error) {
                showToast('error', res.error);
            } else {
                showToast('success', 'Equipamiento añadido ✓');
                setGearForm({ name: "", brand: "", model: "", category: "Calzado" });
                setShowAddGear(false);
                if (profile) {
                    const updated = await getUserGear(profile.id);
                    setUserGear(updated);
                }
            }
        } catch (err) {
            console.error(err);
            showToast('error', 'Error al añadir equipamiento');
        } finally {
            setSaving(false);
        }
    };

    const handleToggleGear = async (gearId: string, currentStatus: boolean) => {
        try {
            const res = await toggleGearActive(gearId, !currentStatus);
            if (res.error) {
                showToast('error', res.error);
            } else {
                setUserGear(prev => prev.map(g => g.id === gearId ? { ...g, is_active: !currentStatus } : g));
                showToast('success', 'Estado de equipamiento actualizado ✓');
            }
        } catch (err) {
            console.error(err);
            showToast('error', 'Error al actualizar estado');
        }
    };

    const handleDeleteGear = async (gearId: string) => {
        if (!confirm('¿Seguro que deseas eliminar este equipamiento?')) return;
        try {
            const res = await deleteGearItem(gearId);
            if (res.error) {
                showToast('error', res.error);
            } else {
                setUserGear(prev => prev.filter(g => g.id !== gearId));
                showToast('info', 'Equipamiento eliminado');
            }
        } catch (err) {
            console.error(err);
            showToast('error', 'Error al eliminar equipamiento');
        }
    };

    useEffect(() => {
        async function loadProfile() {
            // El perfil (lo único que hace falta para pintar la pantalla) se pide
            // directo a Supabase en vez de vía Server Action: getUserProfile()
            // hacía su propio auth.getUser() + query en un round-trip aparte al
            // servidor de Next (con su coste de cold-start), sumado a los otros
            // dos "pisos" secuenciales de abajo. Antes el spinner no se quitaba
            // hasta que las TRES fases (perfil → badges/gear → stats/PRs/
            // workouts/orgs) terminaban una detrás de otra — de ahí la lentitud
            // y la pantalla en blanco al entrar. Ahora se pinta en cuanto
            // llega el perfil, y el resto de datos rellena solo cuando llega
            // (todos con valores por defecto ya sensatos: arrays vacíos, 0s).
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) { setLoading(false); return; }

            const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();

            if (!data) { setLoading(false); return; }

            setProfile(data);
            setFormData({
                full_name: data.full_name || "",
                username: data.username || "",
                bio: data.bio || "",
                main_sport: data.main_sport || "General",
                gym_home: data.gym_home || "",
                location: data.location || "",
                website: data.website || "",
                gender: data.gender || "",
                birth_date: data.birth_date ? data.birth_date.split('T')[0] : "",
                privacy_setting: data.privacy_setting || "public",
                birth_date_public: data.birth_date_public !== false,
            });
            if (data.cover_position !== undefined) {
                setCoverPosition(Number(data.cover_position) || 50);
            }
            if (data.featured_rms) {
                setFeaturedRms(data.featured_rms);
            }

            // Libera la pantalla ya — lo de abajo llega en segundo plano.
            setLoading(false);

            getUpcomingTrial().then(setUpcomingTrial).catch(() => {});

            checkAndAwardBadges(data.id).catch((e) => console.warn("Error awarding badges:", e));
            seedDemoGear(data.id).catch((e) => console.warn("Error seeding gear:", e));
            getAthleteIdentityData(data.id).then(setIdentityData).catch((e) => console.warn("Error identity data:", e));

            const [stats, prSetsRes, workoutsRes, orgs, badgesRes, gearRes] = await Promise.all([
                getCombatStats(data.id),
                supabase
                    .from('workout_sets')
                    .select('exercise_name, weight_kg, is_pr, workouts!inner(user_id, start_time)')
                    .eq('workouts.user_id', data.id)
                    .eq('is_pr', true)
                    .order('weight_kg', { ascending: false })
                    .limit(20),
                supabase
                    .from('workouts')
                    .select('*, workout_sets(id, exercise_name, weight_kg, reps, set_order, is_pr)')
                    .eq('user_id', data.id)
                    .order('start_time', { ascending: false })
                    .limit(30),
                getUserOrganizations(),
                getUserBadges(data.id),
                getUserGear(data.id)
            ]);

            setCombatStats(stats);
            setUserBadges(badgesRes);
            setUserGear(gearRes);

            const prSets = prSetsRes.data;
            if (prSets && prSets.length > 0) {
                const best: Record<string, { exercise: string; weight: number; date: string }> = {};
                prSets.forEach((s: any) => {
                    const name = s.exercise_name;
                    const w = Array.isArray(s.workouts) ? s.workouts[0] : s.workouts;
                    const date = w?.start_time || new Date().toISOString();
                    if (!best[name] || s.weight_kg > best[name].weight) {
                        best[name] = { exercise: name, weight: s.weight_kg, date };
                    }
                });
                const sorted = Object.values(best).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                setAutoRecords(sorted);
            }

            setWorkouts(workoutsRes.data || []);
            setHasOrgs(orgs && orgs.length > 0);
        }
        getAthleteCardStats().then(setAthleteStats);
        loadProfile();
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const onEmojiClick = (emojiData: EmojiClickData) => {
        setFormData(prev => ({ ...prev, bio: prev.bio + emojiData.emoji }));
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const { data: authData } = await supabase.auth.getUser();
            const user = authData?.user;
            if (!user) return;

            // Check if username is being changed
            if (formData.username !== profile?.username) {
                // Validate username uniqueness
                const { data: existingUser, error: checkError } = await supabase
                    .from('profiles')
                    .select('username')
                    .eq('username', formData.username)
                    .neq('id', user.id) // Exclude current user
                    .maybeSingle()

                if (checkError && checkError.code !== 'PGRST116') {
                    console.error("Username check error:", checkError);
                    showToast('error', 'Error al verificar el usuario. Inténtalo de nuevo.');
                    setSaving(false);
                    return;
                }

                if (existingUser) {
                    showToast('error', `@${formData.username} ya está en uso`);
                    setSaving(false);
                    return;
                }
            }

            const { error } = await supabase
                .from('profiles')
                .update({
                    full_name: formData.full_name,
                    username: formData.username,
                    bio: formData.bio,
                    main_sport: formData.main_sport || null,
                    gym_home: formData.gym_home || null,
                    location: formData.location || null,
                    website: formData.website || null,
                    gender: formData.gender || null,
                    birth_date: formData.birth_date || null,
                    privacy_setting: formData.privacy_setting,
                    birth_date_public: formData.birth_date_public,

                    featured_rms: featuredRms,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', user.id);

            if (error) {
                if (error.code === '23505' && error.message.includes('username')) {
                    showToast('error', `@${formData.username} ya está en uso`);
                } else {
                    throw error;
                }
            } else {
                setProfile((prev: any) => ({ ...prev, username: formData.username }));
                showToast('success', 'Perfil guardado correctamente ✓');
                window.dispatchEvent(new CustomEvent('profile-updated'));
                router.refresh();
            }
        } catch (error) {
            console.error("Error updating profile:", error);
            showToast('error', 'Error al guardar. Inténtalo de nuevo.');
        } finally {
            setSaving(false);
        }
    };

    const confirmDeleteAccount = async () => {
        setDeleteModal(false);
        setIsDeleting(true);
        try {
            const res = await deleteProfile();
            if (res.error) {
                showToast('error', res.error);
            } else {
                router.push("/login");
            }
        } catch (error) {
            console.error("Error deleting account:", error);
            showToast('error', 'Error al procesar la solicitud');
        } finally {
            setIsDeleting(false);
        }
    };

    const processImage = (file: File, maxSize: number = 1200): Promise<Blob> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new (window as any).Image();
                img.src = event.target?.result as string;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > maxSize) {
                            height *= maxSize / width;
                            width = maxSize;
                        }
                    } else {
                        if (height > maxSize) {
                            width *= maxSize / height;
                            height = maxSize;
                        }
                    }
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx?.drawImage(img, 0, 0, width, height);
                    canvas.toBlob((blob) => {
                        if (blob) resolve(blob);
                        else reject(new Error("Error al procesar la imagen"));
                    }, 'image/jpeg', 0.85);
                };
                img.onerror = () => reject(new Error("Error al cargar la imagen"));
            };
            reader.onerror = () => reject(new Error("Error al leer el archivo"));
        });
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const processedBlob = await processImage(file, 1000);
            const fileName = `${user.id}-${Date.now()}.jpg`;
            const filePath = fileName;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, processedBlob, {
                    contentType: 'image/jpeg',
                    upsert: true
                });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    avatar_url: publicUrl,
                    updated_at: new Date().toISOString()
                })
                .eq('id', user.id);

            if (updateError) throw updateError;

            setProfile((prev: any) => ({ ...prev, avatar_url: publicUrl }));
            showToast('success', 'Foto de perfil actualizada ✓');
            window.dispatchEvent(new CustomEvent('profile-updated'));
            router.refresh();
        } catch (error: any) {
            console.error("Error uploading image:", error);
            showToast('error', 'Error al subir la imagen. Prueba con un tamaño menor.');
        } finally {
            setUploading(false);
        }
    };

    const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingCover(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const processedBlob = await processImage(file, 1600); // Larger for cover
            const fileName = `cover_${user.id}-${Date.now()}.jpg`;
            const filePath = fileName;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, processedBlob, {
                    contentType: 'image/jpeg',
                    upsert: true
                });

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);

            const { error: updateError } = await supabase
                .from('profiles')
                .update({
                    cover_url: publicUrl,
                    cover_position: 50,
                    updated_at: new Date().toISOString()
                })
                .eq('id', user.id);

            if (updateError) throw updateError;

            setProfile((prev: any) => ({ ...prev, cover_url: publicUrl }));
            setCoverPosition(50);
            showToast('success', 'Foto de portada actualizada ✓');
            window.dispatchEvent(new CustomEvent('profile-updated'));
            router.refresh();
        } catch (error: any) {
            console.error("Error uploading cover:", error);
            showToast('error', 'Error al subir la portada. Prueba con un tamaño menor.');
        } finally {
            setUploadingCover(false);
        }
    };

    const handleRemoveCover = async () => {
        setSaving(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            const { error } = await supabase
                .from('profiles')
                .update({ cover_url: null, cover_position: 50 })
                .eq('id', user.id);

            if (error) throw error;

            setProfile((prev: any) => ({ ...prev, cover_url: null }));
            setCoverPosition(50);
            showToast('info', 'Portada eliminada');
            router.refresh();
        } catch (error) {
            console.error("Error removing cover:", error);
            showToast('error', 'Error al eliminar la portada');
        } finally {
            setSaving(false);
        }
    };

    const startRepositioning = () => {
        setIsRepositioning(true);
        setStartPos(coverPosition);
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!isRepositioning) return;
        setIsDragging(true);
        setStartY(e.clientY);
        setStartPos(coverPosition);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        const deltaY = e.clientY - startY;
        const newPos = Math.max(0, Math.min(100, startPos - (deltaY / 2)));
        setCoverPosition(newPos);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    // Touch events for mobile cover repositioning
    const handleTouchStart = (e: React.TouchEvent) => {
        if (!isRepositioning) return;
        setIsDragging(true);
        setStartY(e.touches[0].clientY);
        setStartPos(coverPosition);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isDragging) return;
        e.preventDefault();
        const deltaY = e.touches[0].clientY - startY;
        const newPos = Math.max(0, Math.min(100, startPos - (deltaY / 2)));
        setCoverPosition(newPos);
    };

    const handleTouchEnd = () => {
        setIsDragging(false);
    };

    const savePosition = async () => {
        setSaving(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            await supabase.from('profiles').update({ cover_position: coverPosition }).eq('id', user.id);
            setIsRepositioning(false);
        } catch (error) {
            console.error("Error saving position:", error);
        } finally {
            setSaving(false);
        }
    };

    const addRm = () => {
        if (!newRm.weight) return;
        setFeaturedRms([...featuredRms, { ...newRm, id: Date.now() }]);
        setNewRm({ ...newRm, weight: '' }); // Reset weight but keep exercise/unit for convenience
    };

    const removeRm = (id: number) => {
        setFeaturedRms(featuredRms.filter(rm => rm.id !== id));
    };

    const { userStories, openStory } = useStories();
    const storyInputRef = useRef<HTMLInputElement>(null);

    const hasActiveStory = userStories.some((us: any) => us.user.id === profile?.id);

    const handleAvatarClick = () => {
        if (hasActiveStory) {
            openStory(profile?.id);
        } else {
            // En la página de edición de perfil, si no hay historia activa,
            // priorizamos cambiar la foto de perfil al hacer clic en el avatar
            fileInputRef.current?.click();
        }
    };

    const handleStoryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Limit file size to 50MB to avoid server action timeouts
        if (file.size > 50 * 1024 * 1024) {
            showToast('error', 'El archivo es demasiado grande. Límite: 50MB');
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('media', file);

            const res = await createStory(formData);
            if (res.error) {
                showToast('error', `Error al subir la historia: ${res.error}`);
            } else {
                router.refresh();
                // We should also refresh stories if there's a context or local state
            }
        } catch (err) {
            console.error("Profile story upload failed:", err);
            showToast('error', 'Error inesperado al subir la historia.');
        } finally {
            setUploading(false);
        }
    };

    if (loading) {
        // Skeleton con la misma silueta de la página real (portada + avatar +
        // tabs) en vez de un spinner suelto sobre fondo vacío — mismo criterio
        // ya aplicado en Explorar/Mensajes.
        return (
            <div className="max-w-7xl mx-auto pb-20 px-0 md:px-8 space-y-8 animate-pulse">
                <div className="h-48 md:h-64 bg-white/5 md:rounded-[2rem]" />
                <div className="px-4 md:px-0 -mt-16 flex items-end gap-4">
                    <div className="w-28 h-28 rounded-full bg-white/10 border-4 border-background shrink-0" />
                    <div className="flex-1 space-y-2 pb-2">
                        <div className="h-5 w-40 bg-white/10 rounded-full" />
                        <div className="h-3 w-24 bg-white/5 rounded-full" />
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-3 px-4 md:px-0">
                    {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white/5 rounded-2xl" />)}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 md:px-0">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-white/5 rounded-2xl" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-7xl mx-auto pb-20 px-0 md:px-8 space-y-8 animate-fade-in">

            {/* ── Toast notification ── */}
            {toast && (
                <div className={clsx(
                    "fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3.5 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center gap-3 shadow-2xl border backdrop-blur-xl animate-in slide-in-from-bottom-4 duration-300 whitespace-nowrap",
                    toast.type === 'success' && "bg-green-950/90 border-green-500/40 text-green-400",
                    toast.type === 'error' && "bg-red-950/90 border-red-500/40 text-red-400",
                    toast.type === 'info' && "bg-black/90 border-white/20 text-white/80"
                )}>
                    {toast.type === 'success' && <Check className="w-4 h-4 shrink-0" />}
                    {toast.type === 'error' && <X className="w-4 h-4 shrink-0" />}
                    {toast.msg}
                </div>
            )}

            {/* ── Delete account modal ── */}
            {deleteModal && (
                <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={() => setDeleteModal(false)}>
                    <div className="bg-[#0f0f0f] border border-red-500/30 rounded-3xl p-8 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
                            <AlertTriangle className="w-7 h-7 text-red-500" />
                        </div>
                        <h3 className="text-xl font-black text-white text-center uppercase italic mb-2">¿Eliminar cuenta?</h3>
                        <p className="text-xs text-gray-500 text-center mb-6 leading-relaxed">Esta acción es <span className="text-red-400 font-black">irreversible</span>. Perderás todos tus datos, entrenamientos, récords personales y trofeos de por vida.</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteModal(false)}
                                className="flex-1 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-white/10">
                                Cancelar
                            </button>
                            <button
                                onClick={confirmDeleteAccount}
                                disabled={isDeleting}
                                className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50">
                                {isDeleting ? 'Eliminando...' : 'Eliminar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* Header / Banner */}
            <div className={`relative group rounded-none md:rounded-[40px] overflow-hidden border-b md:border border-white/5 shadow-2xl dark-section ${isRepositioning ? 'cursor-ns-resize' : ''}`}>
                <div
                    className="h-64 bg-gradient-to-r from-brand-red via-brand-red/80 to-brand-gray relative group/cover select-none"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    {profile?.cover_url ? (
                        <>
                            <Image
                                src={profile.cover_url}
                                alt="Cover"
                                fill
                                className="object-cover pointer-events-none"
                                style={{ objectPosition: `center ${coverPosition}%` }}
                            />
                            {/* Red transparent overlay */}
                            <div className="absolute inset-0 bg-brand-red/10 mix-blend-multiply"></div>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>
                        </>
                    ) : (
                        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=2070&auto=format&fit=crop')] bg-cover opacity-20 mix-blend-overlay"></div>
                    )}

                    {!isRepositioning ? (
                        <div className="absolute top-4 right-4 flex gap-2 z-20">
                            {profile?.cover_url && (
                                <button
                                    onClick={startRepositioning}
                                    className="bg-black/50 text-white p-2 rounded-xl sm:opacity-0 group-hover/cover:opacity-100 transition-all hover:bg-brand-red backdrop-blur-sm flex items-center gap-2 text-[10px] font-bold uppercase"
                                >
                                    <Move className="w-4 h-4" /> <span className="hidden sm:inline">Reposicionar</span>
                                </button>
                            )}
                            <button
                                onClick={() => fileInputCoverRef.current?.click()}
                                className="bg-black/50 text-white p-2 rounded-xl sm:opacity-0 group-hover/cover:opacity-100 transition-all hover:bg-brand-red backdrop-blur-sm"
                                disabled={uploadingCover}
                            >
                                {uploadingCover ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
                            </button>
                            {profile?.cover_url && (
                                <button
                                    onClick={handleRemoveCover}
                                    className="bg-black/50 text-white p-2 rounded-xl sm:opacity-0 group-hover/cover:opacity-100 transition-all hover:bg-brand-red backdrop-blur-sm"
                                    title="Eliminar Portada"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px] z-20">
                            <div className="bg-black/80 p-2 rounded-2xl flex gap-2 border border-white/10 shadow-2xl">
                                <button
                                    onClick={savePosition}
                                    className="bg-brand-red hover:bg-red-600 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-2"
                                >
                                    <Check className="w-4 h-4" /> Guardar
                                </button>
                                <button
                                    onClick={() => { setIsRepositioning(false); setCoverPosition(startPos); }}
                                    className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-2"
                                >
                                    <X className="w-4 h-4" /> Cancelar
                                </button>
                            </div>
                            <p className="absolute bottom-4 text-xs text-white font-bold uppercase tracking-widest bg-black/40 px-3 py-1 rounded-full">Arrastra para mover la foto</p>
                        </div>
                    )}

                    <input
                        type="file"
                        ref={fileInputCoverRef}
                        onChange={handleCoverUpload}
                        accept="image/*"
                        className="hidden"
                    />

                    {/* Avatar and Profile Info INSIDE cover */}
                    <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end gap-5 z-10">
                        <div className="relative group/avatar">
                            <div
                                onClick={handleAvatarClick}
                                className={clsx(
                                    "w-32 h-32 md:w-40 md:h-40 rounded-full border-4 overflow-hidden relative shadow-glow-red transition-all cursor-pointer bg-black z-10",
                                    hasActiveStory ? "border-brand-red shadow-[0_0_30px_rgba(239,68,68,0.6)]" : "border-[#020202] group-hover/avatar:scale-[1.02]"
                                )}
                            >
                                {profile?.avatar_url ? (
                                    <Image src={profile.avatar_url} alt="Profile" fill className="object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-gray-800">
                                        <User className="w-12 h-12 text-gray-600" />
                                    </div>
                                )}

                                {uploading && (
                                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                                    </div>
                                )}

                                {!hasActiveStory && (
                                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                                        <Plus className="w-8 h-8 text-white drop-shadow-lg" />
                                    </div>
                                )}
                            </div>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute -bottom-2 -right-2 p-2.5 bg-brand-red text-white rounded-xl shadow-xl hover:bg-red-700 transition-all border-2 border-black z-20"
                                disabled={uploading}
                                title="Cambiar Foto de Perfil"
                            >
                                <Camera className="w-4 h-4" />
                            </button>

                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleImageUpload}
                                accept="image/*"
                                className="hidden"
                            />

                            <input
                                type="file"
                                ref={storyInputRef}
                                onChange={handleStoryUpload}
                                accept="image/*,video/*"
                                className="hidden"
                            />
                        </div>

                        <div className="pb-2 flex flex-col sm:flex-row sm:items-end justify-between flex-1 gap-4 ml-2">
                            <div>
                                <h1 className="text-3xl md:text-5xl font-outfit font-black text-white italic uppercase tracking-tighter drop-shadow-lg flex items-center gap-2">
                                    {profile?.full_name || 'Anonymous Athlete'}
                                </h1>
                                <p className="text-brand-red font-black tracking-[0.2em] text-[10px] md:text-xs uppercase mt-1 drop-shadow-md">
                                    @{profile?.username || 'user'}
                                </p>
                            </div>
                            <div className="flex gap-2 mb-2">
                                {profile?.username && (
                                    <Link
                                        href={`/dashboard/profile/${profile.username}`}
                                        className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-[8px] md:text-[10px] font-black uppercase tracking-widest px-3 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl border border-white/10 backdrop-blur-md transition-all shadow-xl"
                                    >
                                        Ver Perfil <ExternalLink className="w-2.5 h-2.5 md:w-3 md:h-3" />
                                    </Link>
                                )}
                                {hasOrgs && (
                                    <Link
                                        href="/dashboard/gyms"
                                        className="flex items-center gap-1.5 bg-brand-red hover:bg-red-700 text-white text-[8px] md:text-[10px] font-black uppercase tracking-widest px-3 py-1.5 md:px-4 md:py-2 rounded-lg md:rounded-xl shadow-xl transition-all"
                                    >
                                        <Building2 className="w-2.5 h-2.5 md:w-3 md:h-3" /> Mis Centros
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Unified Tab Navigation ── */}
            <div className="sticky top-[60px] z-30 -mx-4 md:mx-0 bg-black/90 backdrop-blur-xl border-b border-white/[0.06]">
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-2.5 px-4 md:px-0">
                    {[
                        { id: 'identity', label: 'Identidad', icon: Trophy },
                        { id: 'prs', label: 'PRs & Marcas', icon: Dumbbell },
                        { id: 'competitions', label: 'Competencias', icon: Award },
                        { id: 'stats', label: 'Stats', icon: TrendingUp },
                        { id: 'settings', label: 'Ajustes', icon: Settings },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = identityTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setIdentityTab(tab.id as any)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-[10px] font-black font-outfit uppercase tracking-widest whitespace-nowrap transition-all shrink-0 ${
                                    isActive
                                        ? 'bg-[#DC2626] text-white shadow-[0_0_18px_rgba(220,38,38,0.35)]'
                                        : 'text-gray-500 hover:text-white hover:bg-white/[0.06]'
                                }`}
                            >
                                <Icon className="w-3.5 h-3.5" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Trial Banner ── */}
            {upcomingTrial && (
                <div className="bg-gradient-to-r from-[#DC2626]/20 to-black border border-[#DC2626]/50 rounded-3xl p-6 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 animate-in slide-in-from-top-4 fade-in duration-500">
                    <div className="relative z-10 flex-1">
                        <div className="flex items-center gap-3 mb-2">
                            <span className="bg-[#DC2626] text-white text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded shadow-[0_0_10px_rgba(220,38,38,0.5)] animate-pulse">Clase de Prueba Confirmada</span>
                        </div>
                        <h3 className="text-2xl font-outfit font-black italic text-white uppercase">{upcomingTrial.class?.name || 'Clase'}</h3>
                        <div className="flex items-center gap-2 text-gray-300">
                            <MapPin className="w-4 h-4 text-[#DC2626]" />
                            <p className="font-bold text-sm tracking-wide">{upcomingTrial.organization?.name}</p>
                        </div>
                    </div>
                    <div className="relative z-10 flex flex-col items-center md:items-end gap-0 bg-black/40 p-4 rounded-xl border border-white/[0.06] backdrop-blur-md shrink-0">
                        <div className="text-3xl font-black text-white tabular-nums tracking-tight">
                            {new Date(upcomingTrial.scheduled_date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="text-[#DC2626] font-bold uppercase tracking-widest text-xs">
                            {new Date(upcomingTrial.scheduled_date).toLocaleDateString("es-ES", { weekday: 'long', day: 'numeric', month: 'long' })}
                        </div>
                    </div>
                    <div className="absolute -right-4 -bottom-4 opacity-10 pointer-events-none rotate-12">
                        <Calendar size={180} />
                    </div>
                </div>
            )}

            {/* ── TAB: IDENTIDAD ── */}
            {identityTab === 'identity' && (
                <div className="space-y-4 px-4 md:px-0">
                    {/* Fitness Passport — modalidades + nivel */}
                    {profile && (
                        <FitnessPassportHeader
                            profile={profile}
                            isOwner={true}
                            sportsModalities={identityData.profileData?.sports_modalities || ['Hyrox', 'CrossFit', 'Running']}
                            athleteLevel={identityData.profileData?.athlete_level || 'Rx'}
                            primaryDiscipline={identityData.profileData?.primary_discipline || 'Functional Training'}
                            homeBox={formData.gym_home}
                            linkedProfessionals={identityData.linkedProfessionals || []}
                            onUpdateHeader={(newModalities, newLevel, newDiscipline) => {
                                setIdentityData(prev => ({
                                    ...prev,
                                    profileData: {
                                        ...prev.profileData,
                                        sports_modalities: newModalities,
                                        athlete_level: newLevel,
                                        primary_discipline: newDiscipline
                                    }
                                }));
                            }}
                        />
                    )}

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-4 gap-2">
                        {[
                            { label: 'Entrenos', value: workouts.length, color: 'text-white' },
                            { label: 'PRs', value: autoRecords.length, color: 'text-[#DC2626]' },
                            { label: 'Victorias', value: combatStats.wins, color: 'text-green-400' },
                            { label: 'XP', value: (profile?.xp_points || 0).toLocaleString(), color: 'text-yellow-400' },
                        ].map((stat) => (
                            <div key={stat.label} className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-3 text-center">
                                <p className={`text-lg font-black font-outfit italic ${stat.color}`}>{stat.value}</p>
                                <p className="text-[9px] text-gray-600 font-black uppercase tracking-widest mt-0.5">{stat.label}</p>
                            </div>
                        ))}
                    </div>

                    {/* Athlete Card */}
                    {profile && !hasOrgs && (
                        <AthleteCard
                            profile={{
                                full_name: athleteStats?.full_name || profile.full_name || 'Athlete',
                                username: athleteStats?.username || profile.username || 'user',
                                avatar_url: athleteStats?.avatar_url || profile.avatar_url,
                                level: athleteStats?.level || profile.level,
                                xp: athleteStats?.xp_points || profile.xp_points,
                                sport: athleteStats?.main_sport || profile.main_sport || 'crossfit',
                                power_stat: athleteStats?.power_stat ?? 0,
                                endurance_stat: athleteStats?.endurance_stat ?? 0,
                                agility_stat: athleteStats?.agility_stat ?? 0,
                                consistency_stat: athleteStats?.consistency_stat ?? 0,
                            }}
                            stats={{
                                totalWorkouts: athleteStats?.totalWorkouts ?? workouts.length,
                                totalVolume: athleteStats?.totalVolume ?? 0,
                                streak: athleteStats?.streak ?? 0,
                                prCount: athleteStats?.prCount ?? 0,
                                wins: combatStats.wins,
                            }}
                        />
                    )}

                    {/* Galería rápida */}
                    <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]">
                            <LayoutGrid className="w-3.5 h-3.5 text-[#DC2626]" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-white">Galería</span>
                        </div>
                        <div className="p-3">
                            {profile?.id && <UserMediaGallery userId={profile.id} />}
                        </div>
                    </div>

                    {/* Badges & Logros */}
                    <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <Award className="w-3.5 h-3.5 text-[#DC2626]" />
                                <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-white">Logros & Medallas</span>
                            </div>
                            <span className="text-[9px] font-black text-[#DC2626] bg-[#DC2626]/10 px-2 py-0.5 rounded-full border border-[#DC2626]/20">
                                {userBadges.length} desbloqueados
                            </span>
                        </div>
                        {userBadges.length > 0 ? (
                            <div className="grid grid-cols-1 gap-2">
                                {userBadges.map((ub: any) => (
                                    <div key={ub.id} className="flex items-center gap-3 bg-black/40 border border-white/[0.06] rounded-xl p-3">
                                        <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0">
                                            <Award className="w-4 h-4 text-yellow-500" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-black text-white uppercase truncate">{ub.badge?.name}</p>
                                            <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider line-clamp-1">{ub.badge?.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 bg-black/20 rounded-xl border border-dashed border-white/[0.06]">
                                <Award className="w-7 h-7 text-gray-700 mx-auto mb-1.5 opacity-50" />
                                <p className="text-[10px] text-gray-600 font-black font-outfit uppercase tracking-wider">Sin medallas obtenidas aún</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── TAB: PRs & MARCAS ── */}
            {identityTab === 'prs' && (
                <div className="space-y-4 px-4 md:px-0 py-2">
                    {autoRecords.length > 0 && (
                        <div className="bg-[#0a0a0a] border border-[#DC2626]/20 rounded-2xl p-4">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <Trophy className="w-3.5 h-3.5 text-[#DC2626]" />
                                    <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-white">Récords de Entrenos</span>
                                </div>
                                <span className="text-[9px] font-black text-[#DC2626] bg-[#DC2626]/10 px-2 py-0.5 rounded-full border border-[#DC2626]/20">
                                    {autoRecords.length} ejercicios
                                </span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {autoRecords.map((rec, i) => (
                                    <div key={i} className="flex items-center gap-2 bg-black/30 border border-white/[0.06] rounded-xl p-2.5">
                                        <div className="w-8 h-8 bg-[#DC2626]/10 rounded-lg flex items-center justify-center shrink-0">
                                            <Trophy className="w-3.5 h-3.5 text-[#DC2626]" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-[10px] font-black text-white uppercase truncate">{rec.exercise}</p>
                                            <p className="text-sm font-black text-[#DC2626] italic leading-tight">{rec.weight} <span className="text-[9px] text-gray-500 not-italic">kg</span></p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <PersonalRecordsGrid
                        prs={identityData.prs}
                        isOwner={true}
                        onPRsUpdated={(updated) => setIdentityData(prev => ({ ...prev, prs: updated }))}
                    />
                </div>
            )}

            {/* ── TAB: COMPETENCIAS ── */}
            {identityTab === 'competitions' && (
                <div className="px-4 md:px-0 py-2">
                    <CompetitionsTimeline
                        competitions={identityData.competitions}
                        isOwner={true}
                        onCompetitionsUpdated={(updated) => setIdentityData(prev => ({ ...prev, competitions: updated }))}
                    />
                </div>
            )}

            {/* ── TAB: STATS ── */}
            {identityTab === 'stats' && (
                <div className="space-y-4 px-4 md:px-0 py-2">
                    {!hasOrgs && (
                        <>
                            <SkillTree stats={{
                                power: profile?.power_stat || 0,
                                endurance: profile?.endurance_stat || 0,
                                agility: profile?.agility_stat || 0,
                                consistency: profile?.consistency_stat || 0
                            }} />
                            <HealthHub />
                        </>
                    )}

                    {/* Nivel & XP */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4 flex items-center gap-3">
                            <div className="w-10 h-10 bg-[#DC2626]/10 rounded-xl flex items-center justify-center text-[#DC2626]">
                                <Trophy className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-black font-outfit text-white">{profile?.level || 'Principiante'}</p>
                                <p className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">Rango Actual</p>
                            </div>
                        </div>
                        <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4 flex items-center gap-3">
                            <div className="w-10 h-10 bg-yellow-400/10 rounded-xl flex items-center justify-center text-yellow-500">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-black font-outfit text-white">{(profile?.xp_points || 0).toLocaleString()}</p>
                                <p className="text-[9px] text-gray-500 uppercase font-bold tracking-wider">XP Total</p>
                            </div>
                        </div>
                    </div>

                    {/* Registro de Combate */}
                    <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Swords className="w-3.5 h-3.5 text-[#DC2626]" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-white">Registro de Combate</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="bg-black/40 p-3 rounded-xl text-center border border-white/[0.06]">
                                <p className="text-xl font-black text-white italic">{combatStats.wins}</p>
                                <p className="text-[9px] text-green-500 font-black uppercase mt-0.5">Victorias</p>
                            </div>
                            <div className="bg-black/40 p-3 rounded-xl text-center border border-white/[0.06]">
                                <p className="text-xl font-black text-white italic">{combatStats.losses}</p>
                                <p className="text-[9px] text-[#DC2626] font-black uppercase mt-0.5">Derrotas</p>
                            </div>
                            <div className="bg-black/40 p-3 rounded-xl text-center border border-white/[0.06]">
                                <p className="text-xl font-black text-white italic">
                                    {(combatStats.total > 0 ? (combatStats.wins / combatStats.total) * 100 : 0).toFixed(0)}%
                                </p>
                                <p className="text-[9px] text-gray-500 font-black uppercase mt-0.5">Tasa</p>
                            </div>
                        </div>
                    </div>

                    {/* Trofeos */}
                    <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Award className="w-3.5 h-3.5 text-[#DC2626]" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-white">Progreso de Trofeos</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <div className="w-10 h-10 rounded-xl bg-[#DC2626]/10 flex items-center justify-center text-[#DC2626] border border-[#DC2626]/20" title="Iron Beast">
                                <Dumbbell className="w-5 h-5" />
                            </div>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${combatStats.wins > 0 ? 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20' : 'bg-white/5 text-gray-700 border-white/[0.06] opacity-40'}`} title="Arena Gladiator">
                                <Swords className="w-5 h-5" />
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-[#DC2626]/10 flex items-center justify-center text-[#DC2626] border border-[#DC2626]/20" title="Hardened Veteran">
                                <Award className="w-5 h-5" />
                            </div>
                        </div>
                    </div>

                    {/* Staff & Pros */}
                    <LinkedProfessionalsCard
                        linkedProfessionals={identityData.linkedProfessionals}
                        isOwner={true}
                        onProfessionalsUpdated={(updated) => setIdentityData(prev => ({ ...prev, linkedProfessionals: updated }))}
                    />

                    {/* Boxes & Gimnasios */}
                    <GymPassportStamps
                        stamps={identityData.gymStamps}
                        isOwner={true}
                        onStampsUpdated={(updated) => setIdentityData(prev => ({ ...prev, gymStamps: updated }))}
                    />
                </div>
            )}

            {/* ── TAB: AJUSTES ── */}
            {identityTab === 'settings' && (
                <div className="space-y-5 px-4 md:px-0 py-2">
                    {/* Settings Form */}
                    <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4 md:p-8">
                        <form onSubmit={handleSave} className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <FormInput label="Nombre Completo" name="full_name" value={formData.full_name} onChange={handleChange} placeholder="ej. Alex Sterling" icon={<User className="w-4 h-4" />} />
                                <FormInput label="Nombre de Usuario" name="username" value={formData.username} onChange={handleChange} placeholder="alex_sterling" icon={<Hash className="w-4 h-4" />} />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between ml-1">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500">Biografía</label>
                                    <span className={clsx("text-[10px] font-bold tabular-nums", formData.bio.length > 240 ? "text-[#DC2626]" : "text-gray-600")}>{formData.bio.length}/260</span>
                                </div>
                                <div className="relative">
                                    <textarea name="bio" value={formData.bio} onChange={handleChange} maxLength={260} rows={4} placeholder="Cuéntale a la comunidad sobre tu camino fitness..." className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 text-white focus:outline-none focus:border-[#DC2626] transition-all resize-none placeholder:text-gray-700" />
                                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="absolute right-3 bottom-3 text-gray-400 hover:text-yellow-400 transition-colors">
                                        <Smile className="w-5 h-5" />
                                    </button>
                                    {showEmojiPicker && (
                                        <div className="absolute right-0 top-full mt-2 z-50">
                                            <EmojiPicker theme={Theme.DARK} onEmojiClick={onEmojiClick} width={300} height={400} />
                                            <div className="fixed inset-0 z-[-1]" onClick={() => setShowEmojiPicker(false)}></div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Fecha de Nacimiento</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Calendar className="w-4 h-4" /></div>
                                        <input type="date" name="birth_date" value={formData.birth_date} onChange={handleChange} className="w-full bg-black/40 border border-white/10 rounded-2xl pl-9 pr-3 py-3 text-white text-sm focus:outline-none focus:border-[#DC2626] transition-all [color-scheme:dark]" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Género</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"><UserCircle2 className="w-4 h-4" /></div>
                                        <select name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-black/40 border border-white/10 rounded-2xl pl-9 pr-3 py-3 text-white text-sm focus:outline-none focus:border-[#DC2626] transition-all appearance-none">
                                            <option value="">Prefiero no decirlo</option>
                                            <option value="male">Masculino</option>
                                            <option value="female">Femenino</option>
                                            <option value="non_binary">No binario</option>
                                            <option value="other">Otro</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Ubicación</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><MapPin className="w-4 h-4" /></div>
                                        <input type="text" name="location" value={formData.location} onChange={handleChange} placeholder="Madrid, España" className="w-full bg-black/40 border border-white/10 rounded-2xl pl-9 pr-3 py-3 text-white text-sm focus:outline-none focus:border-[#DC2626] transition-all placeholder:text-gray-700" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Sitio Web / Link</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"><Globe className="w-4 h-4" /></div>
                                        <input type="url" name="website" value={formData.website} onChange={handleChange} placeholder="https://tu-web.com" className="w-full bg-black/40 border border-white/10 rounded-2xl pl-9 pr-3 py-3 text-white text-sm focus:outline-none focus:border-[#DC2626] transition-all placeholder:text-gray-700" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Deporte Principal</label>
                                    <select name="main_sport" value={formData.main_sport} onChange={handleChange} className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 text-white focus:outline-none focus:border-[#DC2626] transition-all appearance-none">
                                        <option value="General">Fitness General</option>
                                        <option value="Cross Training">Cross Training</option>
                                        <option value="Powerlifting">Powerlifting</option>
                                        <option value="Bodybuilding">Culturismo</option>
                                        <option value="Running">Running</option>
                                        <option value="Calisthenics">Calistenia</option>
                                        <option value="Hybrid">Hybrid</option>
                                        <option value="OCR">OCR</option>
                                        <option value="Otros">Otros</option>
                                    </select>
                                </div>
                                <FormInput label="Gimnasio Principal" name="gym_home" value={formData.gym_home} onChange={handleChange} placeholder="Gimnasio RIVAL HQ" icon={<MapPin className="w-4 h-4" />} />
                            </div>

                            {/* PRs Destacados */}
                            <div className="space-y-4 pt-4 border-t border-white/[0.06]">
                                <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Récords Personales Destacados</label>
                                <div className="space-y-2">
                                    {featuredRms.map((rm: any) => (
                                        <div key={rm.id} className="flex items-center justify-between bg-black/40 p-3 rounded-xl border border-white/[0.06]">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-[#DC2626]/10 rounded-lg flex items-center justify-center text-[#DC2626]"><Dumbbell className="w-4 h-4" /></div>
                                                <div>
                                                    <p className="text-sm font-bold text-white">{rm.exercise}</p>
                                                    <p className="text-[10px] text-gray-500 font-bold uppercase">{rm.weight} {rm.unit}</p>
                                                </div>
                                            </div>
                                            <button type="button" onClick={() => removeRm(rm.id)} className="p-2 text-gray-600 hover:text-[#DC2626] transition-colors"><X className="w-4 h-4" /></button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <select value={newRm.exercise} onChange={(e) => setNewRm({ ...newRm, exercise: e.target.value })} className="flex-1 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-xs font-bold outline-none focus:border-[#DC2626]/50 min-w-0">
                                        <option value="Snatch">Snatch</option>
                                        <option value="Clean & Jerk">Clean &amp; Jerk</option>
                                        <option value="Deadlift">Deadlift</option>
                                        <option value="Back Squat">Back Squat</option>
                                        <option value="Front Squat">Front Squat</option>
                                        <option value="Bench Press">Bench Press</option>
                                        <option value="Overhead Press">Overhead Press</option>
                                        <option value="Strict Press">Strict Press</option>
                                        <option value="Push Press">Push Press</option>
                                        <option value="Overhead Squat">Overhead Squat</option>
                                        <option value="Squat Clean">Squat Clean</option>
                                        <option value="Power Clean">Power Clean</option>
                                        <option value="Weighted Pull-up">Weighted Pull-up</option>
                                        <option value="Murph">Murph</option>
                                        <option value="Fran">Fran</option>
                                        <option value="Grace">Grace</option>
                                        <option value="Isabel">Isabel</option>
                                        <option value="5k Run">5k Run</option>
                                        <option value="Hyrox">Hyrox</option>
                                        <option value="Deka">Deka</option>
                                        <option value="21k Run">21k Run</option>
                                        <option value="42k Run">42k Run</option>
                                    </select>
                                    <input type="text" placeholder="0" value={newRm.weight} onChange={(e) => setNewRm({ ...newRm, weight: e.target.value })} className="w-16 md:w-20 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-center text-xs font-bold outline-none focus:border-[#DC2626]/50" />
                                    <select value={newRm.unit} onChange={(e) => setNewRm({ ...newRm, unit: e.target.value })} className="w-16 md:w-20 bg-black/40 border border-white/10 rounded-xl p-3 text-white text-xs font-bold outline-none focus:border-[#DC2626]/50">
                                        <option value="kg">kg</option>
                                        <option value="lb">lb</option>
                                        <option value="min">min</option>
                                        <option value="time">time</option>
                                    </select>
                                    <button type="button" onClick={addRm} className="p-3 bg-white/10 hover:bg-[#DC2626] text-white rounded-xl transition-colors shrink-0"><Plus className="w-4 h-4" /></button>
                                </div>
                            </div>

                            {/* Privacidad */}
                            <div className="space-y-4 pt-4 border-t border-white/[0.06]">
                                <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Privacidad y Seguridad</label>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="bg-black/40 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-[#DC2626]/10 flex items-center justify-center text-[#DC2626]"><Lock className="w-4 h-4" /></div>
                                            <div>
                                                <p className="text-sm font-bold text-white">Perfil Privado</p>
                                                <p className="text-[10px] text-gray-500 font-bold uppercase">Solo seguidores ven tu actividad</p>
                                            </div>
                                        </div>
                                        <select name="privacy_setting" value={formData.privacy_setting} onChange={handleChange} className="bg-transparent text-xs font-black text-[#DC2626] uppercase outline-none cursor-pointer">
                                            <option value="public" className="bg-black">Público</option>
                                            <option value="private" className="bg-black">Privado</option>
                                        </select>
                                    </div>
                                    <div className="bg-black/40 border border-white/10 rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-[#DC2626]/10 flex items-center justify-center text-[#DC2626]"><Calendar className="w-4 h-4" /></div>
                                            <div>
                                                <p className="text-sm font-bold text-white">Mostrar Edad</p>
                                                <p className="text-[10px] text-gray-500 font-bold uppercase">Visible en rankings y perfil</p>
                                            </div>
                                        </div>
                                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, birth_date_public: !prev.birth_date_public }))} className={clsx("w-12 h-6 rounded-full transition-all relative", formData.birth_date_public ? "bg-[#DC2626]" : "bg-gray-800")}>
                                            <div className={clsx("absolute top-1 w-4 h-4 bg-white rounded-full transition-all", formData.birth_date_public ? "right-1" : "left-1")} />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end">
                                <button type="submit" disabled={saving} className="bg-[#DC2626] hover:bg-red-700 text-white px-8 py-3 rounded-xl font-black font-outfit flex items-center gap-2 transition-all shadow-[0_0_20px_rgba(220,38,38,0.25)] disabled:opacity-50 text-xs uppercase tracking-widest w-full md:w-auto justify-center">
                                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Guardar Cambios
                                </button>
                            </div>
                        </form>

                        {/* Danger Zone */}
                        <div className="mt-10 pt-6 border-t border-white/[0.06]">
                            <div className="flex items-center gap-3 mb-4">
                                <AlertTriangle className="w-4 h-4 text-red-500" />
                                <h4 className="text-xs font-black font-outfit text-red-500 uppercase tracking-[0.3em]">Zona de Peligro</h4>
                            </div>
                            <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                                <div className="text-center md:text-left">
                                    <p className="text-sm font-bold text-white mb-1">Dar de baja mi cuenta</p>
                                    <p className="text-[10px] text-gray-500 font-bold uppercase">Esto eliminará permanentemente todos tus datos y actividad.</p>
                                </div>
                                <button type="button" onClick={() => setDeleteModal(true)} disabled={isDeleting} className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-red-500/20 transition-all disabled:opacity-50 whitespace-nowrap">
                                    {isDeleting ? "Procesando..." : "Eliminar Cuenta"}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Gear Section */}
                    <div className="bg-[#0a0a0a] border border-white/[0.06] rounded-2xl p-4 md:p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Dumbbell className="w-3.5 h-3.5 text-[#DC2626]" />
                                <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-white">Mi Equipamiento</span>
                            </div>
                            <button type="button" onClick={() => setShowAddGear(!showAddGear)} className="flex items-center gap-1.5 bg-[#DC2626]/10 border border-[#DC2626]/20 text-[#DC2626] text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl hover:bg-[#DC2626] hover:text-white transition-all">
                                <Plus className="w-3.5 h-3.5" /> Añadir
                            </button>
                        </div>

                        {showAddGear && (
                            <form onSubmit={handleAddGear} className="bg-black/30 border border-white/[0.06] rounded-2xl p-4 space-y-4 animate-fade-in">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <FormInput label="Nombre del Equipamiento" name="name" value={gearForm.name} onChange={(e: any) => setGearForm({ ...gearForm, name: e.target.value })} placeholder="ej. Metcon 9" icon={<Dumbbell className="w-4 h-4" />} />
                                    <FormInput label="Marca" name="brand" value={gearForm.brand} onChange={(e: any) => setGearForm({ ...gearForm, brand: e.target.value })} placeholder="ej. Nike" icon={<Building2 className="w-4 h-4" />} />
                                </div>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <FormInput label="Modelo (Opcional)" name="model" value={gearForm.model} onChange={(e: any) => setGearForm({ ...gearForm, model: e.target.value })} placeholder="ej. Metcon 9 Amp" icon={<Hash className="w-4 h-4" />} />
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-gray-500 ml-1">Categoría</label>
                                        <select value={gearForm.category} onChange={(e: any) => setGearForm({ ...gearForm, category: e.target.value })} className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 text-white text-xs font-bold focus:outline-none focus:border-[#DC2626] transition-all appearance-none">
                                            <option value="Calzado">Calzado</option>
                                            <option value="Accesorios">Accesorios</option>
                                            <option value="Ropa">Ropa</option>
                                            <option value="Otro">Otro</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setShowAddGear(false)} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white rounded-lg text-[10px] font-black uppercase">Cancelar</button>
                                    <button type="submit" disabled={saving} className="px-4 py-2 bg-[#DC2626] hover:bg-red-700 text-white rounded-lg text-[10px] font-black uppercase flex items-center gap-1">{saving && <Loader2 className="w-3 h-3 animate-spin" />} Guardar</button>
                                </div>
                            </form>
                        )}

                        {userGear.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {userGear.map((g: any) => (
                                    <div key={g.id} className={clsx("flex items-center gap-3 p-3 rounded-2xl border transition-all relative overflow-hidden group/item", g.is_active ? "bg-[#DC2626]/5 border-[#DC2626]/20" : "bg-black/30 border-white/[0.06]")}>
                                        {g.image_url && (
                                            <div className="w-12 h-12 rounded-xl overflow-hidden relative bg-black/20 shrink-0 border border-white/[0.06]">
                                                <Image src={g.image_url} alt={g.name} fill className="object-cover" />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-xs font-black text-white uppercase truncate">{g.name}</p>
                                                <span className="text-[8px] text-gray-500 font-bold uppercase">{g.category}</span>
                                            </div>
                                            <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider">{g.brand} {g.model && `• ${g.model}`}</p>
                                            <button type="button" onClick={() => handleToggleGear(g.id, g.is_active)} className={clsx("mt-1.5 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border transition-all", g.is_active ? "bg-[#DC2626]/10 border-[#DC2626]/20 text-[#DC2626]" : "bg-white/5 border-white/10 text-gray-500 hover:text-white")}>{g.is_active ? 'Equipado' : 'Usar'}</button>
                                        </div>
                                        <button type="button" onClick={() => handleDeleteGear(g.id)} className="p-2 text-gray-600 hover:text-[#DC2626] transition-colors opacity-0 group-hover/item:opacity-100 absolute top-2 right-2" title="Eliminar"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 bg-black/20 rounded-2xl border border-dashed border-white/[0.06]">
                                <Dumbbell className="w-7 h-7 text-gray-700 mx-auto mb-2 opacity-50 animate-pulse" />
                                <p className="text-xs text-gray-500 font-black font-outfit uppercase tracking-wider">No tienes equipamiento guardado</p>
                                <p className="text-[9px] text-gray-600 font-bold uppercase tracking-wider mt-1">Añade tus zapatillas o cinturón Rogue</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function DetailItem({ icon, label, value }: { icon: any, label: string, value: string }) {
    return (
        <div className="flex items-center justify-between py-1 border-b border-border dark:border-white/5 last:border-0 pb-3">
            <div className="flex items-center gap-3">
                <div className="text-brand-red opacity-60">{icon}</div>
                <span className="text-[10px] uppercase font-black text-gray-500 tracking-wider">{label}</span>
            </div>
            <span className="text-xs font-bold text-white">{value}</span>
        </div>
    );
}

function FormInput({ label, icon, ...props }: any) {
    return (
        <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 ml-1">{label}</label>
            <div className="relative">
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-600">
                    {icon}
                </div>
                <input
                    {...props}
                    className="w-full bg-black/40 border border-white/10 rounded-2xl p-3 pl-8 text-white focus:outline-none focus:border-brand-red transition-all placeholder:text-gray-700"
                />
            </div>
        </div>
    );
}
