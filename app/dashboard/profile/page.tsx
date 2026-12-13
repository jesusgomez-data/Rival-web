"use client";
import { PROFILE_PUBLIC_COLUMNS, fetchMyPrivateProfile } from "@/lib/profile-columns";

import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { deleteProfile } from "../training/actions";
import { getUpcomingTrial } from "../gyms/trial-booking-actions";

import { createClient } from "@/utils/supabase/client";
import { User, Camera, Save, Loader2, Mail, Hash, MapPin, Trophy, Dumbbell, Swords, Award, ExternalLink, TrendingUp, Building2, Smile, Edit2, Move, Check, X, Calendar, LayoutGrid, Settings, Trash2, Lock, AlertTriangle, Globe, UserCircle2, HeartHandshake, Activity, QrCode, Star, Flame, Zap, ShieldCheck, List } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCombatStats } from "../explore/duel-actions";
import { getUserOrganizations } from "../gyms/actions";
import UserMediaGallery from "../UserMediaGallery";
import dynamic from "next/dynamic";
import type { Theme, EmojiClickData } from 'emoji-picker-react';
const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false });
import { useStories } from "../stories/StoryContext";
import StoryBar from "../stories/StoryBar";
import { createStory } from "../stories/actions";
import { Plus, Brain } from "lucide-react";
import { clsx } from "clsx";
const SkillTree = dynamic(() => import("./SkillTree"), { ssr: false });
const HealthHub = dynamic(() => import("./HealthHub"), { ssr: false });
import AthleteCard from "@/components/AthleteCard";
import { getAthleteCardStats } from "../wellness-actions";
import { getUserBadges, getUserGear, addGearItem, toggleGearActive, deleteGearItem, checkAndAwardBadges, seedDemoGear } from "./badge-actions";
import FitnessPassportHeader from "./FitnessPassportHeader";
import PersonalRecordsGrid from "./PersonalRecordsGrid";
import CompetitionsTimeline from "./CompetitionsTimeline";
import LinkedProfessionalsCard from "./LinkedProfessionalsCard";
import GymPassportStamps from "./GymPassportStamps";
import { getAthleteIdentityData, updateSportsModalitiesAndLevel } from "./identity-actions";
import FeedPost from "../FeedPost";

const ATHLETE_LEVELS_MAP = [
    { level: "Amateur", label: "Amateur / Iniciación", color: "from-blue-500 to-indigo-600" },
    { level: "Scaled", label: "Scaled / Adaptado", color: "from-emerald-500 to-teal-600" },
    { level: "Rx", label: "Rx / Competidor Estándar", color: "from-amber-500 to-orange-600" },
    { level: "Elite", label: "Elite / Alto Rendimiento", color: "from-rose-500 to-red-600" },
    { level: "Pro", label: "Pro / Atleta Profesional", color: "from-purple-500 to-pink-600" }
];

const AVAILABLE_SPORTS_LIST = [
    "Hyrox", "CrossFit", "Running", "Powerlifting", "DEKA", "Halterofilia",
    "Track & Field", "Triatlón", "Padel", "Calistenia", "Natación", "Ciclismo", "Obstacle Course (OCR)"
];

export default function ProfilePage() {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadingCover, setUploadingCover] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; msg: string } | null>(null);
    const [deleteModal, setDeleteModal] = useState(false);
    const [identityTab, setIdentityTab] = useState<'activity' | 'gallery' | 'prs' | 'competitions' | 'affiliations' | 'settings'>('activity');
    const [isEditingIdModal, setIsEditingIdModal] = useState(false);
    const [showQrModal, setShowQrModal] = useState(false);
    const [editingModalities, setEditingModalities] = useState<string[]>([]);
    const [editingLevel, setEditingLevel] = useState<string>('Rx');
    const [editingDiscipline, setEditingDiscipline] = useState<string>('Functional Fitness');
    const [savingId, setSavingId] = useState(false);

    const handleOpenEditId = () => {
        const currentUserId = profile?.id;
        let localSaved: any = null;
        if (typeof window !== 'undefined' && currentUserId) {
            const raw = localStorage.getItem(`rivalfit_id_${currentUserId}`);
            if (raw) {
                try { localSaved = JSON.parse(raw); } catch (e) {}
            }
        }

        const currentModalities = (profile?.sports_modalities && profile.sports_modalities.length > 0)
            ? profile.sports_modalities
            : (localSaved?.sports_modalities && localSaved.sports_modalities.length > 0)
                ? localSaved.sports_modalities
                : identityData.profileData?.sports_modalities || ['Hyrox', 'CrossFit', 'Running'];

        const currentLevel = profile?.athlete_level || localSaved?.athlete_level || identityData.profileData?.athlete_level || 'Rx';
        const currentDiscipline = profile?.primary_discipline || profile?.main_sport || localSaved?.primary_discipline || formData.main_sport || identityData.profileData?.primary_discipline || 'Functional Fitness';

        setEditingModalities(currentModalities);
        setEditingLevel(currentLevel);
        setEditingDiscipline(currentDiscipline);
        setIsEditingIdModal(true);
    };

    const toggleEditModality = (sport: string) => {
        if (editingModalities.includes(sport)) {
            if (editingModalities.length === 1) return;
            setEditingModalities(editingModalities.filter(s => s !== sport));
        } else {
            if (editingModalities.length >= 5) return;
            setEditingModalities([...editingModalities, sport]);
        }
    };

    const handleSaveIdCredentials = async () => {
        setSavingId(true);
        try {
            const { data: authData } = await supabase.auth.getUser();
            const currentUserId = authData?.user?.id || profile?.id;

            // 1. Immediately persist locally
            if (currentUserId && typeof window !== 'undefined') {
                localStorage.setItem(`rivalfit_id_${currentUserId}`, JSON.stringify({
                    sports_modalities: editingModalities,
                    athlete_level: editingLevel,
                    primary_discipline: editingDiscipline
                }));
            }

            // 2. Persist to server
            await updateSportsModalitiesAndLevel({
                sports_modalities: editingModalities,
                athlete_level: editingLevel,
                primary_discipline: editingDiscipline
            });

            // 3. Update React states synchronously
            setProfile((prev: any) => ({
                ...(prev || {}),
                sports_modalities: [...editingModalities],
                athlete_level: editingLevel,
                primary_discipline: editingDiscipline,
                main_sport: editingDiscipline
            }));
            setFormData((prev: any) => ({
                ...(prev || {}),
                main_sport: editingDiscipline
            }));
            setIdentityData(prev => ({
                ...prev,
                profileData: {
                    ...(prev.profileData || {}),
                    sports_modalities: [...editingModalities],
                    athlete_level: editingLevel,
                    primary_discipline: editingDiscipline
                }
            }));

            setIsEditingIdModal(false);
            showToast('success', 'RivalFit ID actualizado');
            window.dispatchEvent(new CustomEvent('profile-updated'));
            router.refresh();
        } catch (err) {
            console.error("Save ID credentials error:", err);
            showToast('error', 'Error al guardar');
        } finally {
            setSavingId(false);
        }
    };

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
    const [posts, setPosts] = useState<any[]>([]);
    const [isAdminUser, setIsAdminUser] = useState(false);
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
    const [followersCount, setFollowersCount] = useState<number>(0);
    const [followingCount, setFollowingCount] = useState<number>(0);
    const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
    const [followList, setFollowList] = useState<any[]>([]);
    const [loadingFollowList, setLoadingFollowList] = useState(false);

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

            const [{ data: publicData }, privateData] = await Promise.all([
                supabase.from('profiles').select(PROFILE_PUBLIC_COLUMNS).eq('id', user.id).single(),
                fetchMyPrivateProfile(supabase, user.id),
            ]);
            const data: any = publicData ? { ...(publicData as any), ...(privateData || {}) } : null;

            if (!data) { setLoading(false); return; }

            const savedLocal = typeof window !== 'undefined' ? localStorage.getItem(`rivalfit_id_${user.id}`) : null;
            let parsedLocal: any = null;
            if (savedLocal) {
                try { parsedLocal = JSON.parse(savedLocal); } catch (e) {}
            }

            const resolvedModalities = (data.sports_modalities && data.sports_modalities.length > 0)
                ? data.sports_modalities
                : (parsedLocal?.sports_modalities && parsedLocal.sports_modalities.length > 0)
                    ? parsedLocal.sports_modalities
                    : ['Hyrox', 'CrossFit', 'Running'];

            const resolvedLevel = data.athlete_level || parsedLocal?.athlete_level || 'Rx';
            const resolvedDiscipline = data.primary_discipline || data.main_sport || parsedLocal?.primary_discipline || 'Functional Fitness';

            setProfile({
                ...data,
                sports_modalities: resolvedModalities,
                athlete_level: resolvedLevel,
                primary_discipline: resolvedDiscipline
            });
            setIdentityData(prev => ({
                ...prev,
                profileData: {
                    sports_modalities: resolvedModalities,
                    athlete_level: resolvedLevel,
                    primary_discipline: resolvedDiscipline,
                    gym_home: data.gym_home || prev.profileData?.gym_home || ''
                }
            }));
            setFormData({
                full_name: data.full_name || "",
                username: data.username || "",
                bio: data.bio || "",
                main_sport: resolvedDiscipline,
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

            Promise.all([
                supabase.from('follows').select('id', { count: 'exact', head: true }).eq('following_id', data.id),
                supabase.from('follows').select('id', { count: 'exact', head: true }).eq('follower_id', data.id),
            ]).then(([followersRes, followingRes]) => {
                setFollowersCount(followersRes.count || 0);
                setFollowingCount(followingRes.count || 0);
            }).catch(() => {});

            const [stats, prSetsRes, workoutsRes, postsRes, orgs, badgesRes, gearRes] = await Promise.all([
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
                supabase
                    .from('posts')
                    .select(`
                        *,
                        profiles:user_id (id, full_name, avatar_url, username, is_official),
                        workouts:workout_id (id, title, sport_type, total_volume_kg, workout_sets(*), location_name, metrics),
                        likes:likes(user_id),
                        comments:comments(count)
                    `)
                    .eq('user_id', data.id)
                    .order('created_at', { ascending: false }),
                getUserOrganizations(),
                getUserBadges(data.id),
                getUserGear(data.id)
            ]);

            setCombatStats(stats);
            setUserBadges(badgesRes);
            setUserGear(gearRes);
            setPosts(postsRes.data || []);
            setIsAdminUser(data.role === 'admin' || data.is_admin === true);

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
                setProfile((prev: any) => ({ ...prev, ...formData, featured_rms: featuredRms }));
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
        return (
            <div className="max-w-7xl mx-auto pb-20 px-0 md:px-8 space-y-8 animate-pulse">
                <div className="h-48 md:h-64 bg-muted md:rounded-[2rem]" />
                <div className="px-4 md:px-0 -mt-16 flex items-end gap-4">
                    <div className="w-28 h-28 rounded-3xl bg-muted border-4 border-background shrink-0" />
                    <div className="flex-1 space-y-2 pb-2">
                        <div className="h-5 w-40 bg-muted rounded-full" />
                        <div className="h-3 w-24 bg-muted/60 rounded-full" />
                    </div>
                </div>
                <div className="grid grid-cols-3 gap-3 px-4 md:px-0">
                    {[1, 2, 3].map(i => <div key={i} className="h-16 bg-muted/60 rounded-2xl" />)}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-4 md:px-0">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-muted/60 rounded-2xl" />)}
                </div>
            </div>
        );
    }

    const userLocal = typeof window !== 'undefined' && profile?.id ? localStorage.getItem(`rivalfit_id_${profile.id}`) : null;
    let localCredentials: any = null;
    if (userLocal) {
        try { localCredentials = JSON.parse(userLocal); } catch (e) {}
    }

    const athleteSerial = `RF-${(profile?.username || 'ATHL').slice(0, 4).toUpperCase()}-${(profile?.id || '2026').slice(0, 4).toUpperCase()}`;
    const athleteLevel = profile?.athlete_level || localCredentials?.athlete_level || identityData.profileData?.athlete_level || 'Rx';
    const primaryDiscipline = profile?.primary_discipline || profile?.main_sport || localCredentials?.primary_discipline || formData.main_sport || identityData.profileData?.primary_discipline || 'Functional Fitness';
    const sportsModalities: string[] = (profile?.sports_modalities && profile.sports_modalities.length > 0)
        ? profile.sports_modalities
        : (localCredentials?.sports_modalities && localCredentials.sports_modalities.length > 0)
            ? localCredentials.sports_modalities
            : identityData.profileData?.sports_modalities || ['Hyrox', 'CrossFit', 'Running'];
    const currentLevelObj = ATHLETE_LEVELS_MAP.find(l => l.level === athleteLevel) || ATHLETE_LEVELS_MAP[2];
    const activeCoach = identityData.linkedProfessionals?.find((p: any) => p.role === 'coach' || p.role === 'head_coach') || identityData.linkedProfessionals?.[0];
    const overallRating = Math.min(
        Math.max(
            Math.round(
                (Math.min((profile?.power_stat || 70), 99) * 0.25) +
                (Math.min((profile?.endurance_stat || 75), 99) * 0.25) +
                (Math.min((profile?.agility_stat || 68), 99) * 0.2) +
                (Math.min((profile?.consistency_stat || 80), 99) * 0.15) +
                (Math.min((athleteStats?.streak || 3) * 3, 99) * 0.15)
            ),
            50
        ),
        99
    );

    return (
        <div className="max-w-7xl mx-auto pb-20 px-0 md:px-8 space-y-8 animate-fade-in">

            {/* ── Toast notification (RivalFit Sport HUD Style) ── */}
            {toast && (
                <div className={clsx(
                    "fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2.5 rounded-xl font-mono text-[11px] font-black uppercase tracking-wider flex items-center gap-3 shadow-[0_10px_35px_rgba(0,0,0,0.9)] border backdrop-blur-xl animate-in slide-in-from-bottom-3 duration-200 whitespace-nowrap bg-[#090c11]",
                    toast.type === 'success' && "border-emerald-500/40 text-white shadow-[0_0_25px_rgba(16,185,129,0.15)]",
                    toast.type === 'error' && "border-red-500/50 text-white shadow-[0_0_25px_rgba(239,68,68,0.2)]",
                    toast.type === 'info' && "border-white/20 text-gray-200 shadow-[0_0_25px_rgba(255,255,255,0.05)]"
                )}>
                    <div className="flex items-center gap-1.5 pr-2 border-r border-white/10">
                        <span className={clsx(
                            "w-2 h-2 rounded-sm",
                            toast.type === 'success' && "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse",
                            toast.type === 'error' && "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] animate-pulse",
                            toast.type === 'info' && "bg-white/70"
                        )} />
                        <span className="text-[9px] font-mono font-bold tracking-widest text-gray-400 uppercase">
                            RF // SYS
                        </span>
                    </div>

                    <span className="font-outfit font-black tracking-wide text-xs text-gray-100">
                        {toast.msg}
                    </span>

                    {toast.type === 'success' && (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 ml-1" />
                    )}
                    {toast.type === 'error' && (
                        <X className="w-3.5 h-3.5 text-red-400 shrink-0 ml-1" />
                    )}
                </div>
            )}

            {/* ── Delete account modal ── */}
            {deleteModal && (
                <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={() => setDeleteModal(false)}>
                    <div className="bg-card border border-red-500/30 rounded-3xl p-8 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="w-14 h-14 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center mx-auto mb-5">
                            <AlertTriangle className="w-7 h-7 text-red-500" />
                        </div>
                        <h3 className="text-xl font-black text-foreground text-center uppercase italic mb-2">¿Eliminar cuenta?</h3>
                        <p className="text-xs text-muted-foreground text-center mb-6 leading-relaxed">Esta acción es <span className="text-red-400 font-black">irreversible</span>. Perderás todos tus datos, entrenamientos, récords personales y trofeos de por vida.</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setDeleteModal(false)}
                                className="flex-1 py-3 bg-muted/50 hover:bg-muted text-foreground rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-border">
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
            {/* ═════════ OFFICIAL UNIFIED RIVALFIT ID HERO ═════════ */}
            <div className="dark-section relative rounded-2xl md:rounded-[32px] overflow-hidden border border-white/[0.08] shadow-2xl bg-[#0b0d10] mb-4">
                {/* Cover Backdrop with Reposition / Upload Controls */}
                <div
                    className="h-44 md:h-56 relative group/cover select-none overflow-hidden"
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
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d10] via-[#0b0d10]/40 to-black/30" />
                        </>
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-red-950/40 via-zinc-900 to-[#0b0d10]" />
                    )}

                    {!isRepositioning ? (
                        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
                            {profile?.cover_url && (
                                <button
                                    onClick={startRepositioning}
                                    className="bg-black/60 hover:bg-brand-red text-white p-2 rounded-xl backdrop-blur-md transition-all text-[10px] font-bold"
                                    title="Reposicionar Portada"
                                >
                                    <Move className="w-3.5 h-3.5" />
                                </button>
                            )}
                            <button
                                onClick={() => fileInputCoverRef.current?.click()}
                                className="bg-black/60 hover:bg-brand-red text-white p-2 rounded-xl backdrop-blur-md transition-all"
                                disabled={uploadingCover}
                                title="Cambiar Portada"
                            >
                                {uploadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                            </button>
                            {profile?.cover_url && (
                                <button
                                    onClick={handleRemoveCover}
                                    className="bg-black/60 hover:bg-red-600 text-white p-2 rounded-xl backdrop-blur-md transition-all"
                                    title="Eliminar Portada"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-20">
                            <div className="bg-black/90 p-2 rounded-2xl flex gap-2 border border-white/10 shadow-2xl">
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
                        </div>
                    )}

                    {/* Official RivalFit ID Tag at Top Left */}
                    <div
                        onClick={() => {
                            if (athleteSerial) {
                                navigator.clipboard.writeText(athleteSerial);
                                showToast('info', `Matrícula RivalFit copiada: ${athleteSerial}`);
                            }
                        }}
                        title="Click para copiar RivalFit ID"
                        className="absolute top-3 left-3 z-20 flex items-center gap-1.5 sm:gap-2 bg-black/75 hover:bg-black/90 backdrop-blur-md px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full border border-white/15 hover:border-red-500/50 shadow-lg cursor-pointer transition-all active:scale-95"
                    >
                        <span className="font-outfit font-black tracking-widest text-[9px] sm:text-[10px] text-white uppercase italic">
                            Rival<span className="text-[#DC2626]">Fit</span> ID
                        </span>
                        <span className="text-gray-500 text-xs">|</span>
                        <span className="font-mono text-[9px] sm:text-[10px] text-gray-300 tracking-wider">
                            {athleteSerial}
                        </span>
                    </div>

                    <input
                        type="file"
                        ref={fileInputCoverRef}
                        onChange={handleCoverUpload}
                        accept="image/*"
                        className="hidden"
                    />
                </div>

                {/* Main Profile Info Row */}
                <div className="px-4 sm:px-6 pb-5 -mt-12 sm:-mt-14 relative z-20">
                    <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
                        {/* Avatar, Name and Bio */}
                        <div className="flex items-end gap-3.5 sm:gap-4 w-full sm:w-auto">
                            <div className="relative group/avatar shrink-0">
                                <div
                                    onClick={handleAvatarClick}
                                    className={clsx(
                                        "w-20 h-20 sm:w-28 sm:h-28 rounded-2xl sm:rounded-3xl border-4 overflow-hidden relative shadow-2xl transition-all cursor-pointer bg-black",
                                        hasActiveStory ? "border-brand-red shadow-[0_0_25px_rgba(239,68,68,0.5)]" : "border-[#0b0d10] hover:scale-[1.02]"
                                    )}
                                >
                                    {profile?.avatar_url ? (
                                        <Image src={profile.avatar_url} alt="Profile" fill className="object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center bg-gray-800 text-white font-black text-xl sm:text-2xl">
                                            {(profile?.full_name || 'A')[0]}
                                        </div>
                                    )}

                                    {uploading && (
                                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center backdrop-blur-sm">
                                            <Loader2 className="w-6 h-6 text-white animate-spin" />
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="absolute -bottom-1 -right-1 sm:-bottom-1.5 sm:-right-1.5 p-1.5 sm:p-2 bg-[#DC2626] text-white rounded-lg sm:rounded-xl shadow-xl hover:bg-red-700 transition-all border-2 border-black z-10"
                                    title="Cambiar Foto de Perfil"
                                >
                                    <Camera className="w-3.5 h-3.5" />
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

                            <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                    <h1 className="text-xl sm:text-3xl font-outfit font-black text-white italic uppercase tracking-tight leading-tight">
                                        {profile?.full_name || 'Anonymous Athlete'}
                                    </h1>
                                    {/* RivalFit Authentic Level Badge */}
                                    <span className="inline-flex items-center gap-1 sm:gap-1.5 bg-gradient-to-r from-red-600 to-rose-700 text-white font-black text-[9px] sm:text-[10px] tracking-wider uppercase px-2 sm:px-2.5 py-0.5 rounded-md shadow-[0_0_12px_rgba(220,38,38,0.4)] border border-red-500/30 shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                        {athleteLevel}
                                    </span>
                                </div>

                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <p className="text-gray-300 font-mono font-bold text-xs tracking-wider">
                                        @{profile?.username || 'user'}
                                    </p>
                                    {profile?.username && (
                                        <Link
                                            href={`/dashboard/profile/${profile.username}`}
                                            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 hover:text-white transition-colors"
                                            title="Ver mi perfil público"
                                        >
                                            <span>Perfil público</span>
                                            <ExternalLink className="w-3 h-3" />
                                        </Link>
                                    )}
                                </div>

                                {formData.bio && (
                                    <p className="text-xs text-gray-300 italic line-clamp-2 max-w-lg pt-0.5">
                                        &ldquo;{formData.bio}&rdquo;
                                    </p>
                                )}

                                {/* Métricas reales: WODs, PRs, Seguidores y Seguidos */}
                                <div className="flex items-center flex-wrap gap-x-4 gap-y-1.5 pt-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setIdentityTab('activity')}
                                        className="flex items-baseline gap-1.5 text-left hover:opacity-80 transition-opacity cursor-pointer"
                                    >
                                        <span className="text-sm font-heading font-black text-white tabular-nums">{workouts.length}</span>
                                        <span className="text-[11px] font-medium text-gray-400">WODs</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIdentityTab('prs')}
                                        className="flex items-baseline gap-1.5 text-left hover:opacity-80 transition-opacity cursor-pointer"
                                    >
                                        <span className="text-sm font-heading font-black text-brand-red tabular-nums">{(identityData?.prs?.length || 0) + (featuredRms?.length || 0)}</span>
                                        <span className="text-[11px] font-medium text-gray-400">PRs</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (!profile?.id) return;
                                            setFollowModal('followers');
                                            setLoadingFollowList(true);
                                            setFollowList([]);
                                            const { data: rows } = await supabase
                                                .from('follows')
                                                .select('follower:follower_id(id, full_name, username, avatar_url)')
                                                .eq('following_id', profile.id)
                                                .limit(100);
                                            setFollowList((rows || []).map((r: any) => Array.isArray(r.follower) ? r.follower[0] : r.follower).filter(Boolean));
                                            setLoadingFollowList(false);
                                        }}
                                        className="flex items-baseline gap-1.5 text-left hover:opacity-80 transition-opacity cursor-pointer"
                                    >
                                        <span className="text-sm font-heading font-black text-white tabular-nums">{followersCount}</span>
                                        <span className="text-[11px] font-medium text-gray-400">Seguidores</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={async () => {
                                            if (!profile?.id) return;
                                            setFollowModal('following');
                                            setLoadingFollowList(true);
                                            setFollowList([]);
                                            const { data: rows } = await supabase
                                                .from('follows')
                                                .select('following:following_id(id, full_name, username, avatar_url)')
                                                .eq('follower_id', profile.id)
                                                .limit(100);
                                            setFollowList((rows || []).map((r: any) => Array.isArray(r.following) ? r.following[0] : r.following).filter(Boolean));
                                            setLoadingFollowList(false);
                                        }}
                                        className="flex items-baseline gap-1.5 text-left hover:opacity-80 transition-opacity cursor-pointer"
                                    >
                                        <span className="text-sm font-heading font-black text-white tabular-nums">{followingCount}</span>
                                        <span className="text-[11px] font-medium text-gray-400">Seguidos</span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Top ID Actions — Clean editorial 3-button bar (zero generic tinted pills, no confusing OVR/Rating) */}
                        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto justify-start sm:justify-end pt-2 sm:pt-0">
                            {/* QR Pass */}
                            <button
                                type="button"
                                onClick={() => setShowQrModal(true)}
                                className="flex items-center justify-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-[10px] font-mono font-bold uppercase tracking-widest px-3.5 py-2.5 rounded-lg border border-white/15 hover:border-white/25 transition-colors active:scale-95 cursor-pointer"
                                title="Mostrar mi código QR de atleta"
                            >
                                <QrCode className="w-3.5 h-3.5 text-brand-red shrink-0" />
                                <span>QR Pass</span>
                            </button>

                            {/* Editar ID (solid editorial CTA, no generic translucent red pill) */}
                            <button
                                type="button"
                                onClick={handleOpenEditId}
                                className="flex items-center justify-center gap-1.5 bg-brand-red hover:bg-red-700 text-white text-[10px] font-mono font-bold uppercase tracking-widest px-3.5 py-2.5 rounded-lg border border-brand-red transition-colors active:scale-95 cursor-pointer"
                                title="Editar disciplina, nivel y modalidades"
                            >
                                <Edit2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Editar ID</span>
                            </button>

                            {/* Ajustes */}
                            <button
                                type="button"
                                onClick={() => setIdentityTab(identityTab === 'settings' ? 'activity' : 'settings')}
                                className={clsx(
                                    "flex items-center justify-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest px-3.5 py-2.5 rounded-lg border transition-colors active:scale-95 cursor-pointer",
                                    identityTab === 'settings'
                                        ? "bg-white text-black border-white"
                                        : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-white border-white/15 hover:border-white/25"
                                )}
                                title="Editar perfil, privacidad y ajustes"
                            >
                                <Settings className="w-3.5 h-3.5 shrink-0" />
                                <span>Ajustes</span>
                            </button>
                        </div>
                    </div>

                    {/* Integrated Discipline, Home Box & Coach — All clickable, clean monochrome editorial */}
                    <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center gap-2 overflow-x-auto no-scrollbar whitespace-nowrap">
                        {/* Disciplina Principal -> abre Editar ID */}
                        <button
                            type="button"
                            onClick={handleOpenEditId}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 hover:text-white border border-white/10 transition-colors shrink-0 cursor-pointer"
                            title="Cambiar disciplina principal"
                        >
                            <Zap className="w-3 h-3 text-brand-red" />
                            {primaryDiscipline}
                        </button>

                        {/* Home Box -> abre Pasaporte de Gimnasios */}
                        {formData.gym_home && (
                            <button
                                type="button"
                                onClick={() => setIdentityTab('affiliations')}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 hover:text-white border border-white/10 transition-colors shrink-0 cursor-pointer"
                                title="Ver mi pasaporte de centros y boxes"
                            >
                                <Building2 className="w-3 h-3 text-zinc-400" />
                                {formData.gym_home}
                            </button>
                        )}

                        {/* Coach -> abre Equipo & Coach */}
                        {activeCoach ? (
                            <button
                                type="button"
                                onClick={() => setIdentityTab('affiliations')}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 hover:text-white border border-white/10 transition-colors shrink-0 cursor-pointer"
                            >
                                <HeartHandshake className="w-3 h-3 text-brand-red" />
                                COACH: {activeCoach.professional?.full_name}
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setIdentityTab('affiliations')}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 hover:text-white bg-transparent hover:bg-white/[0.06] border border-dashed border-white/15 hover:border-white/30 transition-colors cursor-pointer shrink-0"
                            >
                                <HeartHandshake className="w-3 h-3 text-brand-red" /> + Vincular Coach
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* ── UNIFIED TAB NAVIGATION (ICON + CLEAR LABEL) ── */}
            <div className="sticky top-[60px] z-30 -mx-4 md:mx-0 bg-card/95 backdrop-blur-xl border-b border-border md:rounded-2xl md:border">
                <div className="grid grid-cols-5 w-full">
                    {[
                        { id: 'activity', label: 'Actividad', title: 'Entrenamientos & Actividad', icon: List },
                        { id: 'gallery', label: 'Galería', title: 'Galería & Medallas', icon: LayoutGrid },
                        { id: 'prs', label: 'Récords', title: 'Récords & Rendimiento', icon: Activity },
                        { id: 'competitions', label: 'Agenda', title: 'Competencias & Agenda', icon: Calendar },
                        { id: 'settings', label: 'Ajustes', title: 'Ajustes y Editar Perfil', icon: Settings },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = identityTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setIdentityTab(tab.id as any)}
                                className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-3 sm:py-3.5 px-1 transition-colors cursor-pointer group ${
                                    isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                                }`}
                                title={tab.title}
                            >
                                <Icon className={clsx("w-4 h-4 transition-transform group-active:scale-90", isActive && "text-brand-red")} />
                                <span className="text-[9px] sm:text-[11px] font-black uppercase tracking-wider truncate">
                                    {tab.label}
                                </span>
                                {isActive && (
                                    <motion.div
                                        layoutId="profileTabIndicator"
                                        className="absolute bottom-0 left-2 right-2 h-[2px] bg-brand-red rounded-full"
                                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Trial Banner ── */}
            {upcomingTrial && (
                <div className="dark-section bg-gradient-to-r from-[#DC2626]/20 to-black border border-[#DC2626]/50 rounded-3xl p-6 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 animate-in slide-in-from-top-4 fade-in duration-500 my-4">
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

            {/* ── TAB: EQUIPO & BOX ── */}
            {identityTab === 'affiliations' && (
                <div className="space-y-4 px-4 md:px-0 py-2">
                    <LinkedProfessionalsCard
                        linkedProfessionals={identityData.linkedProfessionals}
                        isOwner={true}
                        onProfessionalsUpdated={(updated) => setIdentityData(prev => ({ ...prev, linkedProfessionals: updated }))}
                    />

                    <GymPassportStamps
                        stamps={identityData.gymStamps}
                        isOwner={true}
                        onStampsUpdated={(updated) => setIdentityData(prev => ({ ...prev, gymStamps: updated }))}
                    />
                </div>
            )}

            {/* ── TAB 1: MURO DE PUBLICACIONES & WODs (FEED SOCIAL) ── */}
            {identityTab === 'activity' && (
                <div className="space-y-6 px-4 md:px-0 py-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <List className="w-4 h-4 text-[#DC2626]" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-[0.25em] text-foreground">
                                Muro de Publicaciones & WODs
                            </span>
                        </div>
                        {posts.length > 0 && (
                            <span className="text-[9px] font-black font-outfit uppercase tracking-wider text-[#DC2626] bg-[#DC2626]/10 px-2.5 py-0.5 rounded-full border border-[#DC2626]/20">
                                {posts.length} {posts.length === 1 ? 'WOD / Post' : 'WODs / Posts'}
                            </span>
                        )}
                    </div>

                    {posts.length > 0 ? (
                        <div className="space-y-6">
                            {posts.map((post: any) => (
                                <FeedPost
                                    key={post.id}
                                    postId={post.id}
                                    username={post.profiles?.username || profile?.username}
                                    user={post.profiles?.full_name || profile?.full_name || post.profiles?.username || profile?.username || 'Atleta'}
                                    action={post.workouts ? `completó ${post.workouts.title}` : "publicó una actualización"}
                                    time={new Date(post.created_at).toLocaleDateString('es-ES', {
                                        weekday: 'short',
                                        day: 'numeric',
                                        month: 'short'
                                    })}
                                    avatar={post.profiles?.avatar_url || profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.profiles?.full_name || profile?.full_name || 'User')}&background=random`}
                                    image={post.media_url}
                                    mediaType={post.media_type}
                                    initialLikes={post.likes ? post.likes.length : 0}
                                    hasLikedInitial={!!(profile && post.likes && post.likes.some((l: any) => l.user_id === profile.id))}
                                    comments={post.comments?.[0]?.count || 0}
                                    caption={post.caption}
                                    workoutData={post.workouts}
                                    music_url={post.music_url}
                                    thumbnail_url={post.thumbnail_url}
                                    cover_url={post.cover_url}
                                    isAdminUser={isAdminUser}
                                    currentUserId={profile?.id}
                                    authorId={post.user_id}
                                    viewCount={post.view_count || 0}
                                    post_type={post.post_type}
                                    wod_data={post.wod_data}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-card border border-border p-12 rounded-3xl text-center space-y-3">
                            <div className="w-12 h-12 bg-muted/40 border border-border rounded-2xl flex items-center justify-center mx-auto text-muted-foreground">
                                <List className="w-6 h-6" />
                            </div>
                            <h4 className="text-xs font-black font-outfit text-foreground uppercase tracking-widest">
                                Sin publicaciones ni WODs todavía
                            </h4>
                            <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                                Tus entrenamientos completados, WODs registrados y publicaciones aparecerán aquí en tu muro de atleta.
                            </p>
                            <Link
                                href="/dashboard/training"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-[#DC2626] hover:bg-red-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-red-950/40 mt-2"
                            >
                                <Dumbbell className="w-3.5 h-3.5" /> Registrar Entrenamiento
                            </Link>
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB: GALERÍA & MEDALLAS ── */}
            {identityTab === 'gallery' && (
                <div className="space-y-4 px-4 md:px-0 py-2">
                    {/* Badges & Logros Desbloqueados */}
                    <div className="bg-card border border-border rounded-2xl p-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <Award className="w-3.5 h-3.5 text-brand-red" />
                                <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-foreground">Logros & Medallas</span>
                            </div>
                            <span className="text-[9px] font-black text-[#DC2626] bg-[#DC2626]/10 px-2 py-0.5 rounded-full border border-[#DC2626]/20">
                                {userBadges.length} desbloqueados
                            </span>
                        </div>
                        {userBadges.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {userBadges.map((ub: any) => (
                                    <div key={ub.id} className="flex items-center gap-3 bg-muted/30 border border-border rounded-xl p-3">
                                        <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0">
                                            <Award className="w-4 h-4 text-yellow-500" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-black text-foreground uppercase truncate">{ub.badge?.name}</p>
                                            <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider line-clamp-1">{ub.badge?.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 bg-muted/20 rounded-xl border border-dashed border-border">
                                <Award className="w-7 h-7 text-muted-foreground/40 mx-auto mb-1.5" />
                                <p className="text-[10px] text-muted-foreground font-black font-outfit uppercase tracking-wider">Sin medallas obtenidas aún</p>
                            </div>
                        )}
                    </div>

                    {/* Galería de momentos */}
                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                            <LayoutGrid className="w-3.5 h-3.5 text-brand-red" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-foreground">Galería de Momentos</span>
                        </div>
                        <div className="p-3">
                            {profile?.id && <UserMediaGallery userId={profile.id} />}
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 3: RÉCORDS PERSONALES & RENDIMIENTO (ACTIVITY PULSE ICON) ── */}
            {identityTab === 'prs' && (
                <div className="space-y-6 px-4 md:px-0 py-2">
                    {/* Récords Personales Destacados */}
                    <PersonalRecordsGrid
                        prs={identityData.prs}
                        autoRecords={autoRecords}
                        featuredRms={featuredRms}
                        isOwner={true}
                        onFeaturedRmsUpdated={setFeaturedRms}
                        onPRsUpdated={(updated) => setIdentityData(prev => ({ ...prev, prs: updated }))}
                    />

                    {/* Rendimiento & Stats */}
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
                        <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
                            <div className="w-10 h-10 bg-brand-red/10 rounded-xl flex items-center justify-center text-brand-red">
                                <Trophy className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-black font-outfit text-foreground">{profile?.level || 'Principiante'}</p>
                                <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">Rango Actual</p>
                            </div>
                        </div>
                        <div className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3">
                            <div className="w-10 h-10 bg-yellow-400/10 rounded-xl flex items-center justify-center text-yellow-500">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-black font-outfit text-foreground">{(profile?.xp_points || 0).toLocaleString()}</p>
                                <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider">XP Total</p>
                            </div>
                        </div>
                    </div>

                    {/* Registro de Combate */}
                    <div className="bg-card border border-border rounded-2xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Swords className="w-3.5 h-3.5 text-brand-red" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-foreground">Registro de Combate</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="bg-muted/30 p-3 rounded-xl text-center border border-border">
                                <p className="text-xl font-black text-foreground italic">{combatStats.wins}</p>
                                <p className="text-[9px] text-green-500 font-black uppercase mt-0.5">Victorias</p>
                            </div>
                            <div className="bg-muted/30 p-3 rounded-xl text-center border border-border">
                                <p className="text-xl font-black text-foreground italic">{combatStats.losses}</p>
                                <p className="text-[9px] text-brand-red font-black uppercase mt-0.5">Derrotas</p>
                            </div>
                            <div className="bg-muted/30 p-3 rounded-xl text-center border border-border">
                                <p className="text-xl font-black text-foreground italic">
                                    {(combatStats.total > 0 ? (combatStats.wins / combatStats.total) * 100 : 0).toFixed(0)}%
                                </p>
                                <p className="text-[9px] text-muted-foreground font-black uppercase mt-0.5">Tasa</p>
                            </div>
                        </div>
                    </div>

                    {/* Trofeos */}
                    <div className="bg-card border border-border rounded-2xl p-4">
                        <div className="flex items-center gap-2 mb-3">
                            <Award className="w-3.5 h-3.5 text-brand-red" />
                            <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-foreground">Progreso de Trofeos</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <div className="w-10 h-10 rounded-xl bg-brand-red/10 flex items-center justify-center text-brand-red border border-brand-red/20" title="Iron Beast">
                                <Dumbbell className="w-5 h-5" />
                            </div>
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${combatStats.wins > 0 ? 'bg-brand-red/10 text-brand-red border-brand-red/20' : 'bg-muted/40 text-muted-foreground/40 border-border opacity-40'}`} title="Arena Gladiator">
                                <Swords className="w-5 h-5" />
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-brand-red/10 flex items-center justify-center text-brand-red border border-brand-red/20" title="Hardened Veteran">
                                <Award className="w-5 h-5" />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 4: COMPETENCIAS & AGENDA (CALENDAR ICON) ── */}
            {identityTab === 'competitions' && (
                <div className="space-y-6 px-4 md:px-0 py-2">
                    <CompetitionsTimeline
                        competitions={identityData.competitions}
                        isOwner={true}
                        onCompetitionsUpdated={(updated) => setIdentityData(prev => ({ ...prev, competitions: updated }))}
                    />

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
                    <button
                        onClick={() => setIdentityTab('prs')}
                        className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground bg-muted/30 border border-border px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
                    >
                        <X className="w-3.5 h-3.5 text-[#DC2626]" /> Volver al Perfil
                    </button>
                    {/* Settings Form */}
                    <div className="bg-card border border-border rounded-2xl p-4 md:p-8">
                        <form onSubmit={handleSave} className="space-y-6">
                            <div className="grid md:grid-cols-2 gap-6">
                                <FormInput label="Nombre Completo" name="full_name" value={formData.full_name} onChange={handleChange} placeholder="ej. Alex Sterling" icon={<User className="w-4 h-4" />} />
                                <FormInput label="Nombre de Usuario" name="username" value={formData.username} onChange={handleChange} placeholder="alex_sterling" icon={<Hash className="w-4 h-4" />} />
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between ml-1">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground">Biografía</label>
                                    <span className={clsx("text-[10px] font-bold tabular-nums", formData.bio.length > 240 ? "text-brand-red" : "text-muted-foreground")}>{formData.bio.length}/260</span>
                                </div>
                                <div className="relative">
                                    <textarea name="bio" value={formData.bio} onChange={handleChange} maxLength={260} rows={4} placeholder="Cuéntale a la comunidad sobre tu camino fitness..." className="w-full bg-background border border-border rounded-2xl p-3 text-foreground focus:outline-none focus:border-brand-red transition-all resize-none placeholder:text-muted-foreground/50" />
                                    <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="absolute right-3 bottom-3 text-gray-400 hover:text-yellow-400 transition-colors">
                                        <Smile className="w-5 h-5" />
                                    </button>
                                    {showEmojiPicker && (
                                        <div className="absolute right-0 top-full mt-2 z-50">
                                            <EmojiPicker theme={'dark' as Theme} onEmojiClick={onEmojiClick} width={300} height={400} />
                                            <div className="fixed inset-0 z-[-1]" onClick={() => setShowEmojiPicker(false)}></div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Fecha de Nacimiento</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Calendar className="w-4 h-4" /></div>
                                        <input type="date" name="birth_date" value={formData.birth_date} onChange={handleChange} className="w-full bg-background border border-border rounded-2xl pl-9 pr-3 py-3 text-foreground text-sm focus:outline-none focus:border-brand-red transition-all" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Género</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"><UserCircle2 className="w-4 h-4" /></div>
                                        <select name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-background border border-border rounded-2xl pl-9 pr-3 py-3 text-foreground text-sm focus:outline-none focus:border-brand-red transition-all appearance-none">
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
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Ubicación</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><MapPin className="w-4 h-4" /></div>
                                        <input type="text" name="location" value={formData.location} onChange={handleChange} placeholder="Madrid, España" className="w-full bg-background border border-border rounded-2xl pl-9 pr-3 py-3 text-foreground text-sm focus:outline-none focus:border-brand-red transition-all placeholder:text-muted-foreground/50" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Sitio Web / Link</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"><Globe className="w-4 h-4" /></div>
                                        <input type="url" name="website" value={formData.website} onChange={handleChange} placeholder="https://tu-web.com" className="w-full bg-background border border-border rounded-2xl pl-9 pr-3 py-3 text-foreground text-sm focus:outline-none focus:border-brand-red transition-all placeholder:text-muted-foreground/50" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Deporte Principal</label>
                                    <select name="main_sport" value={formData.main_sport} onChange={handleChange} className="w-full bg-background border border-border rounded-2xl p-3 text-foreground focus:outline-none focus:border-brand-red transition-all appearance-none">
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
                            <div className="space-y-4 pt-4 border-t border-border">
                                <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Récords Personales Destacados</label>
                                <div className="space-y-2">
                                    {featuredRms.map((rm: any) => (
                                        <div key={rm.id} className="flex items-center justify-between bg-muted/30 p-3 rounded-xl border border-border">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-brand-red/10 rounded-lg flex items-center justify-center text-brand-red"><Dumbbell className="w-4 h-4" /></div>
                                                <div>
                                                    <p className="text-sm font-bold text-foreground">{rm.exercise}</p>
                                                    <p className="text-[10px] text-muted-foreground font-bold uppercase">{rm.weight} {rm.unit}</p>
                                                </div>
                                            </div>
                                            <button type="button" onClick={() => removeRm(rm.id)} className="p-2 text-gray-600 hover:text-[#DC2626] transition-colors"><X className="w-4 h-4" /></button>
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <select value={newRm.exercise} onChange={(e) => setNewRm({ ...newRm, exercise: e.target.value })} className="flex-1 bg-background border border-border rounded-xl p-3 text-foreground text-xs font-bold outline-none focus:border-brand-red/50 min-w-0">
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
                                    <input type="text" placeholder="0" value={newRm.weight} onChange={(e) => setNewRm({ ...newRm, weight: e.target.value })} className="w-16 md:w-20 bg-background border border-border rounded-xl p-3 text-foreground text-center text-xs font-bold outline-none focus:border-brand-red/50" />
                                    <select value={newRm.unit} onChange={(e) => setNewRm({ ...newRm, unit: e.target.value })} className="w-16 md:w-20 bg-background border border-border rounded-xl p-3 text-foreground text-xs font-bold outline-none focus:border-brand-red/50">
                                        <option value="kg">kg</option>
                                        <option value="lb">lb</option>
                                        <option value="min">min</option>
                                        <option value="time">time</option>
                                    </select>
                                    <button type="button" onClick={addRm} className="p-3 bg-muted/50 hover:bg-brand-red text-foreground hover:text-white rounded-xl transition-colors shrink-0"><Plus className="w-4 h-4" /></button>
                                </div>
                            </div>

                            {/* Privacidad */}
                            <div className="space-y-4 pt-4 border-t border-border">
                                <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Privacidad y Seguridad</label>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <div className="bg-muted/30 border border-border rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center text-brand-red"><Lock className="w-4 h-4" /></div>
                                            <div>
                                                <p className="text-sm font-bold text-foreground">Perfil Privado</p>
                                                <p className="text-[10px] text-muted-foreground font-bold uppercase">Solo seguidores ven tu actividad</p>
                                            </div>
                                        </div>
                                        <select name="privacy_setting" value={formData.privacy_setting} onChange={handleChange} className="bg-transparent text-xs font-black text-brand-red uppercase outline-none cursor-pointer">
                                            <option value="public">Público</option>
                                            <option value="private">Privado</option>
                                        </select>
                                    </div>
                                    <div className="bg-muted/30 border border-border rounded-2xl p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center text-brand-red"><Calendar className="w-4 h-4" /></div>
                                            <div>
                                                <p className="text-sm font-bold text-foreground">Mostrar Edad</p>
                                                <p className="text-[10px] text-muted-foreground font-bold uppercase">Visible en rankings y perfil</p>
                                            </div>
                                        </div>
                                        <button type="button" onClick={() => setFormData(prev => ({ ...prev, birth_date_public: !prev.birth_date_public }))} className={clsx("w-12 h-6 rounded-full transition-all relative", formData.birth_date_public ? "bg-brand-red" : "bg-muted-foreground/30")}>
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
                        <div className="mt-10 pt-6 border-t border-border">
                            <div className="flex items-center gap-3 mb-4">
                                <AlertTriangle className="w-4 h-4 text-red-500" />
                                <h4 className="text-xs font-black font-outfit text-red-500 uppercase tracking-[0.3em]">Zona de Peligro</h4>
                            </div>
                            <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                                <div className="text-center md:text-left">
                                    <p className="text-sm font-bold text-foreground mb-1">Dar de baja mi cuenta</p>
                                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Esto eliminará permanentemente todos tus datos y actividad.</p>
                                </div>
                                <button type="button" onClick={() => setDeleteModal(true)} disabled={isDeleting} className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white text-[10px] font-black uppercase tracking-widest rounded-xl border border-red-500/20 transition-all disabled:opacity-50 whitespace-nowrap">
                                    {isDeleting ? "Procesando..." : "Eliminar Cuenta"}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Gear Section */}
                    <div className="bg-card border border-border rounded-2xl p-4 md:p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Dumbbell className="w-3.5 h-3.5 text-brand-red" />
                                <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-foreground">Mi Equipamiento</span>
                            </div>
                            <button type="button" onClick={() => setShowAddGear(!showAddGear)} className="flex items-center gap-1.5 bg-brand-red/10 border border-brand-red/20 text-brand-red text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl hover:bg-brand-red hover:text-white transition-all">
                                <Plus className="w-3.5 h-3.5" /> Añadir
                            </button>
                        </div>

                        {showAddGear && (
                            <form onSubmit={handleAddGear} className="bg-muted/20 border border-border rounded-2xl p-4 space-y-4 animate-fade-in">
                                <div className="grid md:grid-cols-2 gap-4">
                                    <FormInput label="Nombre del Equipamiento" name="name" value={gearForm.name} onChange={(e: any) => setGearForm({ ...gearForm, name: e.target.value })} placeholder="ej. Metcon 9" icon={<Dumbbell className="w-4 h-4" />} />
                                    <FormInput label="Marca" name="brand" value={gearForm.brand} onChange={(e: any) => setGearForm({ ...gearForm, brand: e.target.value })} placeholder="ej. Nike" icon={<Building2 className="w-4 h-4" />} />
                                </div>
                                <div className="grid md:grid-cols-2 gap-4">
                                    <FormInput label="Modelo (Opcional)" name="model" value={gearForm.model} onChange={(e: any) => setGearForm({ ...gearForm, model: e.target.value })} placeholder="ej. Metcon 9 Amp" icon={<Hash className="w-4 h-4" />} />
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">Categoría</label>
                                        <select value={gearForm.category} onChange={(e: any) => setGearForm({ ...gearForm, category: e.target.value })} className="w-full bg-background border border-border rounded-2xl p-3 text-foreground text-xs font-bold focus:outline-none focus:border-brand-red transition-all appearance-none">
                                            <option value="Calzado">Calzado</option>
                                            <option value="Accesorios">Accesorios</option>
                                            <option value="Ropa">Ropa</option>
                                            <option value="Otro">Otro</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button type="button" onClick={() => setShowAddGear(false)} className="px-4 py-2 bg-muted/50 hover:bg-muted text-foreground rounded-lg text-[10px] font-black uppercase">Cancelar</button>
                                    <button type="submit" disabled={saving} className="px-4 py-2 bg-brand-red hover:bg-red-700 text-white rounded-lg text-[10px] font-black uppercase flex items-center gap-1">{saving && <Loader2 className="w-3 h-3 animate-spin" />} Guardar</button>
                                </div>
                            </form>
                        )}

                        {userGear.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {userGear.map((g: any) => (
                                    <div key={g.id} className={clsx("flex items-center gap-3 p-3 rounded-2xl border transition-all relative overflow-hidden group/item", g.is_active ? "bg-brand-red/5 border-brand-red/20" : "bg-muted/20 border-border")}>
                                        {g.image_url && (
                                            <div className="w-12 h-12 rounded-xl overflow-hidden relative bg-muted/30 shrink-0 border border-border">
                                                <Image src={g.image_url} alt={g.name} fill className="object-cover" />
                                            </div>
                                        )}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-xs font-black text-foreground uppercase truncate">{g.name}</p>
                                                <span className="text-[8px] text-muted-foreground font-bold uppercase">{g.category}</span>
                                            </div>
                                            <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider">{g.brand} {g.model && `• ${g.model}`}</p>
                                            <button type="button" onClick={() => handleToggleGear(g.id, g.is_active)} className={clsx("mt-1.5 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border transition-all", g.is_active ? "bg-brand-red/10 border-brand-red/20 text-brand-red" : "bg-muted/40 border-border text-muted-foreground hover:text-foreground")}>{g.is_active ? 'Equipado' : 'Usar'}</button>
                                        </div>
                                        <button type="button" onClick={() => handleDeleteGear(g.id)} className="p-2 text-muted-foreground/40 hover:text-brand-red transition-colors opacity-0 group-hover/item:opacity-100 absolute top-2 right-2" title="Eliminar"><Trash2 className="w-3.5 h-3.5" /></button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-6 bg-muted/20 rounded-2xl border border-dashed border-border">
                                <Dumbbell className="w-7 h-7 text-muted-foreground/40 mx-auto mb-2 animate-pulse" />
                                <p className="text-xs text-muted-foreground font-black font-outfit uppercase tracking-wider">No tienes equipamiento guardado</p>
                                <p className="text-[9px] text-muted-foreground/70 font-bold uppercase tracking-wider mt-1">Añade tus zapatillas o cinturón Rogue</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ── MODAL: EDITAR RIVALFIT ID ── */}
            {isEditingIdModal && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-card border border-border rounded-2xl md:rounded-3xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar">
                        {/* Top Sport Accent Bar */}
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 rounded-t-3xl" />

                        {/* Modal Header */}
                        <div className="flex items-center justify-between pb-4 border-b border-border mt-1">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-red-600/15 border border-red-500/30 text-red-500 flex items-center justify-center font-bold shadow-inner">
                                    <Edit2 className="w-4 h-4" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-outfit font-black uppercase text-foreground tracking-wide">
                                            EDITAR RIVALFIT ID
                                        </h3>
                                        <span className="text-[9px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded">
                                            PASSPORT
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-muted-foreground font-medium">
                                        Personaliza tu disciplina principal, categoría y modalidades de competición
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsEditingIdModal(false)}
                                className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/40 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="space-y-5 py-5">
                            {/* Disciplina Principal */}
                            <div>
                                <label className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-foreground mb-2">
                                    <span className="flex items-center gap-1.5">
                                        <Zap className="w-3.5 h-3.5 text-red-500" />
                                        DISCIPLINA PRINCIPAL
                                    </span>
                                    <span className="text-[9px] text-muted-foreground font-mono">EJ: FUNCTIONAL FITNESS, HYROX</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        value={editingDiscipline}
                                        onChange={(e) => setEditingDiscipline(e.target.value)}
                                        placeholder="Ej: Functional Fitness, Hyrox, CrossFit, Powerlifting..."
                                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-red-500/80 focus:ring-1 focus:ring-red-500/50 transition-all font-medium"
                                    />
                                </div>
                            </div>

                            {/* Nivel / Categoría */}
                            <div>
                                <label className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-foreground mb-2">
                                    <span className="flex items-center gap-1.5">
                                        <Award className="w-3.5 h-3.5 text-amber-500" />
                                        NIVEL / CATEGORÍA OFICIAL
                                    </span>
                                    <span className="text-[9px] text-muted-foreground font-mono">SELECCIONA 1</span>
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {ATHLETE_LEVELS_MAP.map((lvl) => {
                                        const isSelected = editingLevel === lvl.level;
                                        return (
                                            <button
                                                type="button"
                                                key={lvl.level}
                                                onClick={() => setEditingLevel(lvl.level)}
                                                className={clsx(
                                                    "flex items-center justify-between p-3 rounded-xl border text-left transition-all active:scale-[0.98]",
                                                    isSelected
                                                        ? "bg-red-950/30 border-red-500/80 text-foreground shadow-[0_0_15px_rgba(220,38,38,0.2)]"
                                                        : "bg-muted/30 border-border text-muted-foreground hover:border-foreground/20 hover:text-foreground"
                                                )}
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${lvl.color} shadow-sm`} />
                                                    <span className="text-xs font-black uppercase tracking-wide">{lvl.label}</span>
                                                </div>
                                                {isSelected && <Check className="w-4 h-4 text-red-500 shrink-0" />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Modalidades Deportivas */}
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <label className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-foreground">
                                        <Flame className="w-3.5 h-3.5 text-red-500" />
                                        MODALIDADES ACTIVAS
                                    </label>
                                    <span className="text-[10px] font-mono text-muted-foreground">
                                        {editingModalities.length}/5 SELECCIONADAS
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {AVAILABLE_SPORTS_LIST.map((sport) => {
                                        const isSelected = editingModalities.includes(sport);
                                        return (
                                            <button
                                                type="button"
                                                key={sport}
                                                onClick={() => toggleEditModality(sport)}
                                                className={clsx(
                                                    "px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 border active:scale-95 text-left",
                                                    isSelected
                                                        ? "bg-gradient-to-r from-red-600 to-rose-700 text-white border-red-500/60 shadow-[0_0_12px_rgba(220,38,38,0.3)]"
                                                        : "bg-muted/30 text-muted-foreground border-border hover:border-foreground/20 hover:text-foreground"
                                                )}
                                            >
                                                <Flame className={clsx("w-3.5 h-3.5 shrink-0", isSelected ? "text-amber-300" : "text-gray-600")} />
                                                <span className="truncate">{sport}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="flex gap-3 pt-4 border-t border-border">
                            <button
                                type="button"
                                onClick={() => setIsEditingIdModal(false)}
                                className="flex-1 py-3 bg-muted/40 hover:bg-muted text-foreground rounded-xl text-xs font-black uppercase tracking-widest transition-all border border-border active:scale-95"
                            >
                                CANCELAR
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveIdCredentials}
                                disabled={savingId}
                                className="flex-1 py-3 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-[0_0_20px_rgba(220,38,38,0.4)] border border-red-500/50 disabled:opacity-50 flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
                            >
                                {savingId ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" /> GUARDANDO...
                                    </>
                                ) : (
                                    <>
                                        <Check className="w-4 h-4" /> GUARDAR CAMBIOS
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── MODAL: QR ATHLETE PASS (100% Scannable High-Contrast + Copy + Download) ── */}
            {showQrModal && (() => {
                const profileSlug = profile?.username || profile?.id || '';
                const publicProfileUrl = typeof window !== 'undefined'
                    ? `${window.location.origin}/dashboard/profile/${encodeURIComponent(profileSlug)}`
                    : `https://rivalfit.app/dashboard/profile/${encodeURIComponent(profileSlug)}`;
                const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(publicProfileUrl)}&size=320x320&ecc=H&margin=12&color=09090b&bgcolor=ffffff`;

                const handleDownloadQr = async () => {
                    try {
                        const res = await fetch(qrImageUrl);
                        const blob = await res.blob();
                        const blobUrl = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = blobUrl;
                        a.download = `rivalfit-qr-${profileSlug || 'atleta'}.png`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        URL.revokeObjectURL(blobUrl);
                        showToast('success', 'QR Pass descargado ✓');
                    } catch {
                        window.open(qrImageUrl, '_blank');
                    }
                };

                const handleShareQr = async () => {
                    try {
                        if (navigator.share) {
                            await navigator.share({
                                title: `RivalFit ID · ${profile?.full_name || 'Atleta'}`,
                                text: `Perfil oficial de atleta en RivalFit (${athleteSerial})`,
                                url: publicProfileUrl,
                            });
                            return;
                        }
                    } catch {
                        // Fallback to clipboard
                    }
                    try {
                        await navigator.clipboard.writeText(publicProfileUrl);
                        showToast('success', 'Enlace copiado al portapapeles ✓');
                    } catch {
                        showToast('info', publicProfileUrl);
                    }
                };

                return (
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" onClick={() => setShowQrModal(false)}>
                        <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm shadow-2xl relative text-center" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center justify-between pb-3 border-b border-border mb-5">
                                <span className="font-outfit font-black tracking-widest text-xs text-foreground uppercase italic">
                                    Rival<span className="text-brand-red">Fit</span> QR Pass
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setShowQrModal(false)}
                                    className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer"
                                    aria-label="Cerrar"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* High-contrast white quiet-zone QR — scans reliably on all phones & gym check-in readers */}
                            <div className="p-3.5 bg-white rounded-xl border border-border shadow-inner mx-auto inline-block">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={qrImageUrl}
                                    alt={`Código QR de ${profile?.full_name || 'Atleta'}`}
                                    className="w-52 h-52 block"
                                />
                            </div>

                            <div className="mt-4 space-y-1.5">
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            await navigator.clipboard.writeText(athleteSerial);
                                            showToast('success', `ID copiado: ${athleteSerial}`);
                                        } catch {}
                                    }}
                                    className="inline-flex items-center gap-2 font-mono text-xs tracking-widest text-foreground uppercase font-bold hover:text-brand-red transition-colors cursor-pointer"
                                    title="Copiar matrícula RivalFit"
                                >
                                    <span>{athleteSerial}</span>
                                </button>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">
                                    Escanea con cualquier cámara para abrir tu perfil público o hacer check-in en tu box.
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2 mt-5">
                                <button
                                    type="button"
                                    onClick={handleShareQr}
                                    className="py-2.5 bg-brand-red hover:bg-red-700 text-white rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                >
                                    Compartir
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDownloadQr}
                                    className="py-2.5 bg-muted hover:bg-muted/80 text-foreground border border-border rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                >
                                    Descargar PNG
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
            {/* Followers / Following Modal */}
            {followModal && (
                <div
                    className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setFollowModal(null)}
                >
                    <div
                        className="bg-card border border-border rounded-2xl w-full max-w-md max-h-[75vh] flex flex-col overflow-hidden shadow-2xl"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
                            <h3 className="text-sm font-heading font-black uppercase tracking-wider text-foreground">
                                {followModal === 'followers' ? `Seguidores (${followersCount})` : `Seguidos (${followingCount})`}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setFollowModal(null)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                            {loadingFollowList ? (
                                <div className="py-10 flex justify-center">
                                    <Loader2 className="w-5 h-5 animate-spin text-brand-red" />
                                </div>
                            ) : followList.length === 0 ? (
                                <p className="py-10 text-center text-xs text-muted-foreground">
                                    {followModal === 'followers' ? 'Todavía no tienes seguidores.' : 'Todavía no sigues a ningún atleta.'}
                                </p>
                            ) : (
                                followList.map((u: any) => (
                                    <Link
                                        key={u.id}
                                        href={u.username ? `/dashboard/profile/${u.username}` : '#'}
                                        onClick={() => setFollowModal(null)}
                                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-colors"
                                    >
                                        {u.avatar_url ? (
                                            <img src={u.avatar_url} alt="" className="w-9 h-9 rounded-lg object-cover border border-border shrink-0" />
                                        ) : (
                                            <div className="w-9 h-9 rounded-lg bg-muted border border-border flex items-center justify-center text-xs font-bold text-foreground shrink-0">
                                                {(u.full_name || u.username || 'A')[0]}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-foreground truncate">{u.full_name || 'Atleta'}</p>
                                            <p className="text-xs font-mono text-muted-foreground truncate">@{u.username || 'usuario'}</p>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>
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
                <span className="text-[10px] uppercase font-black text-muted-foreground tracking-wider">{label}</span>
            </div>
            <span className="text-xs font-bold text-foreground">{value}</span>
        </div>
    );
}

function FormInput({ label, icon, ...props }: any) {
    return (
        <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground ml-1">{label}</label>
            <div className="relative">
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground">
                    {icon}
                </div>
                <input
                    {...props}
                    className="w-full bg-background border border-border rounded-2xl p-3 pl-8 text-foreground focus:outline-none focus:border-brand-red transition-all placeholder:text-muted-foreground/50"
                />
            </div>
        </div>
    );
}
