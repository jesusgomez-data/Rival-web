'use client'

import { useId } from 'react'
import clsx from 'clsx'

/**
 * Logotipo oficial del menú (RF-080). Las formas y el acabado son los de
 * branding/generate-assets.mjs; la animación del pliegue está en globals.css.
 */
export default function BrandLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
    // Hay un logo en el menú de escritorio y otro en el móvil: ids distintos.
    const id = useId()
    const small = size === 'sm'

    return (
        <span className={clsx('rf-logo inline-flex items-center', small ? 'gap-2' : 'gap-3')}>
            <svg viewBox="0 0 512 512" aria-hidden="true" className={clsx('shrink-0', small ? 'w-7 h-7' : 'w-8 h-8')}>
                <defs>
                    <linearGradient id={`${id}body`} x1="0" y1="0" x2="0.35" y2="1">
                        <stop offset="0" stopColor="#FF5B54" />
                        <stop offset="1" stopColor="#E12D2D" />
                    </linearGradient>
                    <linearGradient id={`${id}fold`} x1="0" y1="0" x2="0.35" y2="1">
                        <stop offset="0" stopColor="#C92222" />
                        <stop offset="1" stopColor="#A31515" />
                    </linearGradient>
                </defs>
                <rect width="512" height="512" rx="112" fill="#09090B" />
                <g transform="translate(256 206) scale(0.84) translate(-260 -256)">
                    <path d="M160 100H280C360 100 390 160 390 210C390 280 340 310 290 310H220L280 412H360L290 310H300C340 310 420 280 420 190C420 110 360 70 260 70H130L100 442H180L160 100Z" fill={`url(#${id}body)`} />
                    <path className="rf-logo-fold" d="M160 100L145 310H220L235 100H160Z" fill={`url(#${id}fold)`} />
                </g>
                <g transform="translate(190 392) scale(0.68)" fill="#FFFFFF">
                    <path d="M0 0H66V20H22V42H56V61H22V100H0Z" />
                    <path d="M82 0H106V100H82Z" />
                    <path d="M122 0H194V20H169V100H147V20H122Z" />
                </g>
            </svg>
            <span className={clsx('font-heading font-bold uppercase italic tracking-tight text-foreground', small ? 'text-xl' : 'text-2xl')}>
                RIVAL
            </span>
        </span>
    )
}
