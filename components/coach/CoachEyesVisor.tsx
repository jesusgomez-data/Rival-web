'use client';

import { useEffect, useState } from 'react';
import clsx from 'clsx';

export type CoachEyeState = 'idle' | 'listening' | 'thinking' | 'responding' | 'happy';

interface CoachEyesVisorProps {
    state: CoachEyeState;
    size?: 'sm' | 'md';
    showLabel?: boolean;
    className?: string;
}

const STATE_LABELS: Record<CoachEyeState, string> = {
    idle: 'Listo',
    listening: 'Te escucho',
    thinking: 'Analizando',
    responding: 'Respondiendo',
    happy: '¡Vamos!',
};

/**
 * Visor óptico animado de Rival Coach.
 * Inspirado en el video de referencia:
 * - En reposo: ojos relajados con parpadeo natural.
 * - Escuchando (usuario escribiendo): ojos atentos mirando hacia abajo al input.
 * - Pensando: abre los ojos y escanea de izquierda a derecha analizando métricas.
 * - Respondiendo: ojos abiertos mirando al usuario con micro-seguimiento vivo y barra de voz.
 * - Happy: breve sonrisa con ojos en arco (^ ^) al completar la respuesta.
 */
export default function CoachEyesVisor({
    state,
    size = 'md',
    showLabel = true,
    className,
}: CoachEyesVisorProps) {
    const [isBlinking, setIsBlinking] = useState(false);
    const [gaze, setGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

    // Parpadeo orgánico periódico
    useEffect(() => {
        if (state === 'happy') {
            setIsBlinking(false);
            return;
        }
        let blinkTimer: ReturnType<typeof setTimeout>;
        let closeTimer: ReturnType<typeof setTimeout>;

        const scheduleBlink = () => {
            const delay = state === 'responding' ? 2400 + Math.random() * 1800 : 3200 + Math.random() * 2600;
            blinkTimer = setTimeout(() => {
                setIsBlinking(true);
                closeTimer = setTimeout(() => {
                    setIsBlinking(false);
                    scheduleBlink();
                }, 130);
            }, delay);
        };

        scheduleBlink();
        return () => {
            clearTimeout(blinkTimer);
            clearTimeout(closeTimer);
        };
    }, [state]);

    // Movimiento de mirada según el estado
    useEffect(() => {
        if (state === 'listening') {
            // Mira ligeramente hacia abajo hacia el usuario que escribe
            setGaze({ x: 0, y: 2.2 });
            return;
        }

        if (state === 'thinking') {
            // Escaneo lateral activo: izquierda -> arriba-centro -> derecha -> centro
            const points = [
                { x: -3.2, y: -0.8 },
                { x: 0, y: -1.4 },
                { x: 3.2, y: -0.8 },
                { x: 0, y: 0 },
            ];
            let idx = 0;
            setGaze(points[0]);
            const id = setInterval(() => {
                idx = (idx + 1) % points.length;
                setGaze(points[idx]);
            }, 520);
            return () => clearInterval(id);
        }

        if (state === 'responding') {
            // Mira al usuario con micro-movimientos expresivos mientras responde
            const points = [
                { x: 0, y: 0.4 },
                { x: 1.4, y: 0.2 },
                { x: 0, y: 0.6 },
                { x: -1.4, y: 0.2 },
            ];
            let idx = 0;
            setGaze(points[0]);
            const id = setInterval(() => {
                idx = (idx + 1) % points.length;
                setGaze(points[idx]);
            }, 700);
            return () => clearInterval(id);
        }

        if (state === 'happy') {
            setGaze({ x: 0, y: -0.5 });
            return;
        }

        // Idle: suave mirada ocasional
        setGaze({ x: 0, y: 0 });
        const id = setInterval(() => {
            const subtle = [
                { x: 0, y: 0 },
                { x: 1.2, y: 0 },
                { x: 0, y: 0 },
                { x: -1.2, y: 0 },
            ];
            setGaze(subtle[Math.floor(Math.random() * subtle.length)]);
        }, 3500);
        return () => clearInterval(id);
    }, [state]);

    const isActive = state === 'thinking' || state === 'responding';
    const isOpenWide = state === 'thinking' || state === 'responding' || state === 'listening';

    const dims = size === 'sm' ? { w: 46, h: 24 } : { w: 60, h: 30 };

    return (
        <div
            className={clsx(
                'inline-flex items-center gap-2 select-none',
                className
            )}
            aria-label={`Estado visual del Coach: ${STATE_LABELS[state]}`}
        >
            {/* Visor HUD oscuro con ojos LED animados */}
            <div
                className={clsx(
                    'relative flex items-center justify-center rounded-xl bg-[#090b0f] border transition-all duration-300 overflow-hidden',
                    size === 'sm' ? 'px-1.5 py-1' : 'px-2 py-1.5',
                    isActive
                        ? 'border-brand-red/70 shadow-[0_0_16px_rgba(220,38,38,0.45)]'
                        : state === 'happy'
                            ? 'border-emerald-500/60 shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                            : state === 'listening'
                                ? 'border-brand-red/45 shadow-[0_0_10px_rgba(220,38,38,0.22)]'
                                : 'border-white/15'
                )}
            >
                {/* Brillo ambiental interior */}
                <div
                    className={clsx(
                        'pointer-events-none absolute inset-0 transition-opacity duration-500',
                        isActive ? 'opacity-100' : 'opacity-30'
                    )}
                    style={{
                        background:
                            state === 'happy'
                                ? 'radial-gradient(circle at 50% 50%, rgba(16,185,129,0.22), transparent 72%)'
                                : 'radial-gradient(circle at 50% 50%, rgba(220,38,38,0.25), transparent 72%)',
                    }}
                />

                <svg
                    width={dims.w}
                    height={dims.h}
                    viewBox="0 0 60 30"
                    fill="none"
                    className="relative z-10 overflow-visible"
                >
                    {state === 'happy' ? (
                        /* Ojos felices en arco (^ ^) estilo video de referencia */
                        <g stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" fill="none">
                            <path d="M12 18 Q19 9 26 18" className="transition-all duration-300" />
                            <path d="M34 18 Q41 9 48 18" className="transition-all duration-300" />
                        </g>
                    ) : (
                        /* Ojos abiertos/relajados con pupilas móviles */
                        <g>
                            {/* Ojo Izquierdo */}
                            <g
                                style={{
                                    transform: `translate(${gaze.x}px, ${gaze.y}px)`,
                                    transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                            >
                                <rect
                                    x="12"
                                    y={isBlinking ? 14 : isOpenWide ? 6 : 9}
                                    width="13"
                                    height={isBlinking ? 2.2 : isOpenWide ? 16 : 11}
                                    rx={isBlinking ? 1.1 : 6.5}
                                    fill={isActive ? '#ffffff' : '#f4f4f5'}
                                    style={{
                                        transition: 'all 160ms ease-out',
                                        filter: isActive ? 'drop-shadow(0 0 5px rgba(255,255,255,0.65))' : undefined,
                                    }}
                                />
                                {/* Pupila / destello mirando al usuario cuando está abierto */}
                                {!isBlinking && (
                                    <>
                                        <circle
                                            cx={18.5 + gaze.x * 0.45}
                                            cy={(isOpenWide ? 14 : 14.5) + gaze.y * 0.4}
                                            r={isOpenWide ? 3.2 : 2.3}
                                            fill="#dc2626"
                                            style={{ transition: 'all 260ms ease-out' }}
                                        />
                                        <circle
                                            cx={19.7 + gaze.x * 0.45}
                                            cy={(isOpenWide ? 12.6 : 13.5) + gaze.y * 0.4}
                                            r="1.15"
                                            fill="#ffffff"
                                            style={{ transition: 'all 260ms ease-out' }}
                                        />
                                    </>
                                )}
                            </g>

                            {/* Ojo Derecho */}
                            <g
                                style={{
                                    transform: `translate(${gaze.x}px, ${gaze.y}px)`,
                                    transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                                }}
                            >
                                <rect
                                    x="35"
                                    y={isBlinking ? 14 : isOpenWide ? 6 : 9}
                                    width="13"
                                    height={isBlinking ? 2.2 : isOpenWide ? 16 : 11}
                                    rx={isBlinking ? 1.1 : 6.5}
                                    fill={isActive ? '#ffffff' : '#f4f4f5'}
                                    style={{
                                        transition: 'all 160ms ease-out',
                                        filter: isActive ? 'drop-shadow(0 0 5px rgba(255,255,255,0.65))' : undefined,
                                    }}
                                />
                                {!isBlinking && (
                                    <>
                                        <circle
                                            cx={41.5 + gaze.x * 0.45}
                                            cy={(isOpenWide ? 14 : 14.5) + gaze.y * 0.4}
                                            r={isOpenWide ? 3.2 : 2.3}
                                            fill="#dc2626"
                                            style={{ transition: 'all 260ms ease-out' }}
                                        />
                                        <circle
                                            cx={42.7 + gaze.x * 0.45}
                                            cy={(isOpenWide ? 12.6 : 13.5) + gaze.y * 0.4}
                                            r="1.15"
                                            fill="#ffffff"
                                            style={{ transition: 'all 260ms ease-out' }}
                                        />
                                    </>
                                )}
                            </g>

                            {/* Indicador sutil de voz cuando responde */}
                            {state === 'responding' && (
                                <rect
                                    x="24"
                                    y="25.5"
                                    width="12"
                                    height="2.2"
                                    rx="1.1"
                                    fill="#dc2626"
                                    className="animate-pulse"
                                />
                            )}
                        </g>
                    )}
                </svg>
            </div>

            {showLabel && (
                <span
                    className={clsx(
                        'hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest transition-colors',
                        isActive
                            ? 'text-brand-red'
                            : state === 'happy'
                                ? 'text-emerald-500'
                                : 'text-muted-foreground'
                    )}
                >
                    <span
                        className={clsx(
                            'w-1.5 h-1.5 rounded-full',
                            isActive
                                ? 'bg-brand-red animate-ping'
                                : state === 'happy'
                                    ? 'bg-emerald-500'
                                    : state === 'listening'
                                        ? 'bg-amber-400 animate-pulse'
                                        : 'bg-emerald-500/80'
                        )}
                    />
                    {STATE_LABELS[state]}
                </span>
            )}
        </div>
    );
}
