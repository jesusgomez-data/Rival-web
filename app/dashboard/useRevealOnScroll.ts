'use client'

import { useEffect, useState } from 'react'

const HIDE_AFTER_MS = 2500

/**
 * RF-082: con `enabled`, devuelve false salvo mientras el usuario se desplaza.
 * Escucha el gesto (dedo o rueda) y no el evento `scroll`, para que aparezca
 * aunque la lista sea corta y no salte con el auto-scroll del chat.
 */
export function useRevealOnScroll(enabled: boolean): boolean {
    const [revealed, setRevealed] = useState(false)

    useEffect(() => {
        if (!enabled) return
        let timer: ReturnType<typeof setTimeout>
        const reveal = () => {
            setRevealed(true)
            clearTimeout(timer)
            timer = setTimeout(() => setRevealed(false), HIDE_AFTER_MS)
        }
        const options = { capture: true, passive: true }
        document.addEventListener('touchmove', reveal, options)
        document.addEventListener('wheel', reveal, options)
        return () => {
            clearTimeout(timer)
            setRevealed(false)
            document.removeEventListener('touchmove', reveal, options)
            document.removeEventListener('wheel', reveal, options)
        }
    }, [enabled])

    return !enabled || revealed
}
