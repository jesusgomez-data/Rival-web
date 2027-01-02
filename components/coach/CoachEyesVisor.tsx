'use client';

import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import clsx from 'clsx';

export type CoachEyeState = 'idle' | 'listening' | 'thinking' | 'responding' | 'happy';

interface CoachEyesVisorProps {
    state: CoachEyeState;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

/**
 * Icono rojo oficial de Rival Coach con ojos animados integrados directamente en la esfera roja:
 * - idle: muestra el rayo blanco clásico (Zap).
 * - listening / thinking / responding: aparecen los ojos expresivos directamente sobre el círculo rojo
 *   con pupila oscura + brillo, parpadeo orgánico y seguimiento de mirada, más anillo discontinuo animado.
 * - happy: breve expresión feliz (^ ^) al terminar de responder antes de volver al rayo.
 */
export default function CoachEyesVisor({
    state,
    size = 'md',
    className,
}: CoachEyesVisorProps) {
    const [isBlinking, setIsBlinking] = useState(false);
    const [gaze, setGaze] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

    const showEyes = state !== 'idle';
    const isActive = state === 'thinking' || state === 'responding';

    // Parpadeo natural mientras los ojos están visibles
    useEffect(() => {
        if (!showEyes || state === 'happy') {
            setIsBlinking(false);
            return;
        }
        let blinkTimer: ReturnType<typeof setTimeout>;
        let closeTimer: ReturnType<typeof setTimeout>;

        const scheduleBlink = () => {
            const delay = state === 'responding' ? 2200 + Math.random() * 1600 : 2800 + Math.random() * 2000;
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
    }, [showEyes, state]);

    // Movimiento de mirada según estado
    useEffect(() => {
        if (state === 'listening') {
            setGaze({ x: 0, y: 2.2 });
            return;
        }

        if (state === 'thinking') {
            const points = [
                { x: -2.8, y: -0.6 },
                { x: 0, y: -1.4 },
                { x: 2.8, y: -0.6 },
                { x: 0, y: 0.4 },
            ];
            let idx = 0;
            setGaze(points[0]);
            const id = setInterval(() => {
                idx = (idx + 1) % points.length;
                setGaze(points[idx]);
            }, 480);
            return () => clearInterval(id);
        }

        if (state === 'responding') {
            const points = [
                { x: 0, y: 0.6 },
                { x: 1.5, y: 0.4 },
                { x: 0, y: 0.8 },
                { x: -1.5, y: 0.4 },
            ];
            let idx = 0;
            setGaze(points[0]);
            const id = setInterval(() => {
                idx = (idx + 1) % points.length;
                setGaze(points[idx]);
            }, 650);
            return () => clearInterval(id);
        }

        setGaze({ x: 0, y: 0 });
    }, [state]);

    const sizeConfig =
        size === 'sm'
            ? { wrapper: 'w-8 h-8', ring: '-inset-1', zap: 'w-4 h-4' }
            : size === 'lg'
                ? { wrapper: 'w-12 h-12', ring: '-inset-1.5', zap: 'w-5 h-5' }
                : { wrapper: 'w-10 h-10', ring: '-inset-1.5', zap: 'w-5 h-5' };

    return (
        <div
            className={clsx('relative inline-flex items-center justify-center shrink-0 select-none', sizeConfig.wrapper, className)}
            aria-label={`Rival Coach (${state})`}
        >
            {/* Anillo discontinuo exterior animado cuando está activo (pensando / respondiendo / escuchando) */}
            {showEyes && (
                <svg
                    viewBox="0 0 64 64"
                    className={clsx(
                        'pointer-events-none absolute w-[calc(100%+10px)] h-[calc(100%+10px)] -left-[5px] -top-[5px] transition-opacity duration-300',
                        isActive ? 'animate-[spin_9s_linear_infinite] opacity-95' : 'opacity-55'
                    )}
                >
                    <circle
                        cx="32"
                        cy="32"
                        r="29"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="2.2"
                        strokeDasharray="7 5"
                        strokeLinecap="round"
                    />
                </svg>
            )}

            {/* Esfera roja oficial del Coach */}
            <div
                className={clsx(
                    'relative w-full h-full rounded-full flex items-center justify-center overflow-hidden transition-all duration-300',
                    isActive
                        ? 'shadow-[0_0_20px_rgba(239,68,68,0.65)] scale-[1.03]'
                        : 'shadow-[0_0_15px_rgba(220,38,38,0.45)]'
                )}
                style={{
                    background: 'radial-gradient(circle at 35% 28%, #f87171 0%, #ef4444 45%, #dc2626 100%)',
                }}
            >
                {/* Rayo clásico visible en reposo */}
                <Zap
                    className={clsx(
                        sizeConfig.zap,
                        'text-white fill-current transition-all duration-250',
                        showEyes ? 'opacity-0 scale-50' : 'opacity-100 scale-100'
                    )}
                />

                {/* Ojos expresivos directamente sobre la esfera roja */}
                <svg
                    viewBox="0 0 48 48"
                    className={clsx(
                        'absolute inset-0 w-full h-full transition-all duration-250',
                        showEyes ? 'opacity-100 scale-100' : 'opacity-0 scale-75 pointer-events-none'
                    )}
                >
                    {state === 'happy' ? (
                        /* Ojos felices en arco (^ ^) */
                        <g stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" fill="none">
                            <path d="M11 26 Q16.5 17 22 26" />
                            <path d="M26 26 Q31.5 17 37 26" />
                        </g>
                    ) : (
                        /* Ojos blancos ovalados con pupila negra y destello blanco */
                        <g>
                            {/* Ojo Izquierdo */}
                            <ellipse
                                cx="16.5"
                                cy="24"
                                rx="6.2"
                                ry={isBlinking ? 0.9 : 7.6}
                                fill="#ffffff"
                                style={{ transition: 'ry 110ms ease-out' }}
                            />
                            {!isBlinking && (
                                <g
                                    style={{
                                        transform: `translate(${gaze.x}px, ${gaze.y}px)`,
                                        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                                    }}
                                >
                                    <circle cx="16.5" cy="24.8" r="3.3" fill="#0b0d10" />
                                    <circle cx="17.6" cy="23.5" r="1.2" fill="#ffffff" />
                                </g>
                            )}

                            {/* Ojo Derecho */}
                            <ellipse
                                cx="31.5"
                                cy="24"
                                rx="6.2"
                                ry={isBlinking ? 0.9 : 7.6}
                                fill="#ffffff"
                                style={{ transition: 'ry 110ms ease-out' }}
                            />
                            {!isBlinking && (
                                <g
                                    style={{
                                        transform: `translate(${gaze.x}px, ${gaze.y}px)`,
                                        transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                                    }}
                                >
                                    <circle cx="31.5" cy="24.8" r="3.3" fill="#0b0d10" />
                                    <circle cx="32.6" cy="23.5" r="1.2" fill="#ffffff" />
                                </g>
                            )}
                        </g>
                    )}
                </svg>
            </div>
        </div>
    );
}
