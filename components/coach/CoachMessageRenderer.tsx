'use client';

import React from 'react';

/**
 * Renderiza texto inline con **negrita** y `código/métricas` de forma segura
 * (sin dangerouslySetInnerHTML) con estilo editorial RivalFit.
 */
function renderInline(text: string): React.ReactNode[] {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
            return (
                <strong key={idx} className="font-bold text-foreground">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
            return (
                <code
                    key={idx}
                    className="px-1.5 py-0.5 rounded bg-brand-red/10 text-brand-red font-mono text-[12px] font-bold"
                >
                    {part.slice(1, -1)}
                </code>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

/**
 * Renderizador profesional para las respuestas del Coach Online.
 * Convierte encabezados (##/###), listas con viñetas (- / *), listas numeradas (1.)
 * y negritas (**texto**) en un diseño limpio y deportivo sin mostrar sintaxis Markdown cruda.
 */
export default function CoachMessageRenderer({ content }: { content: string }) {
    const lines = content.replace(/\r\n/g, '\n').split('\n');
    const blocks: React.ReactNode[] = [];

    let i = 0;
    while (i < lines.length) {
        const raw = lines[i].trim();

        // Saltar líneas vacías
        if (!raw) {
            i++;
            continue;
        }

        // Separador horizontal (--- o ===)
        if (/^[-=─═]{3,}$/.test(raw)) {
            blocks.push(<hr key={`hr-${i}`} className="border-border/70 my-3" />);
            i++;
            continue;
        }

        // Cita / Coach Tip destacado (> texto)
        if (/^>\s+/.test(raw)) {
            const quoteLines: string[] = [];
            const startIdx = i;
            while (i < lines.length && /^>\s+/.test(lines[i].trim())) {
                quoteLines.push(lines[i].trim().replace(/^>\s+/, ''));
                i++;
            }
            blocks.push(
                <div
                    key={`quote-${startIdx}`}
                    className="my-3 rounded-xl border border-brand-red/25 bg-brand-red/8 px-3.5 py-2.5 flex items-start gap-2.5"
                >
                    <span className="mt-0.5 text-[10px] font-mono font-black uppercase tracking-widest text-brand-red shrink-0">
                        TIP
                    </span>
                    <p className="text-[13px] leading-relaxed text-foreground/95 font-medium min-w-0 flex-1">
                        {renderInline(quoteLines.join(' '))}
                    </p>
                </div>
            );
            continue;
        }

        // Encabezados (#, ##, ###)
        const headingMatch = raw.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
            const title = headingMatch[1].replace(/\*\*/g, '');
            blocks.push(
                <div
                    key={`h-${i}`}
                    className="mt-4 first:mt-0 mb-2 flex items-center gap-2 border-l-2 border-brand-red pl-2.5"
                >
                    <h4 className="font-heading font-bold uppercase italic tracking-wide text-xs sm:text-[13px] text-foreground">
                        {title}
                    </h4>
                </div>
            );
            i++;
            continue;
        }

        // Lista con viñetas (- , * , • )
        if (/^[-*•]\s+/.test(raw)) {
            const items: string[] = [];
            const startIdx = i;
            while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
                items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
                i++;
            }
            blocks.push(
                <ul key={`ul-${startIdx}`} className="space-y-2 my-2">
                    {items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-foreground/90">
                            <span className="w-1.5 h-1.5 rounded-full bg-brand-red mt-2 shrink-0" />
                            <span className="min-w-0 flex-1">{renderInline(item)}</span>
                        </li>
                    ))}
                </ul>
            );
            continue;
        }

        // Lista numerada (1. , 2. , 1) )
        if (/^\d+[.)]\s+/.test(raw)) {
            const items: { num: string; text: string }[] = [];
            const startIdx = i;
            while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
                const m = lines[i].trim().match(/^(\d+)[.)]\s+(.+)$/);
                if (m) items.push({ num: m[1], text: m[2] });
                i++;
            }
            blocks.push(
                <ol key={`ol-${startIdx}`} className="space-y-2.5 my-2.5">
                    {items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-foreground/90">
                            <span className="w-5 h-5 rounded-md bg-brand-red/12 border border-brand-red/25 text-brand-red font-mono text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                                {item.num}
                            </span>
                            <span className="min-w-0 flex-1">{renderInline(item.text)}</span>
                        </li>
                    ))}
                </ol>
            );
            continue;
        }

        // Párrafo normal (agrupa líneas seguidas que no sean otro tipo de bloque)
        const paraLines: string[] = [raw];
        const startIdx = i;
        i++;
        while (
            i < lines.length &&
            lines[i].trim() &&
            !/^#{1,3}\s+/.test(lines[i].trim()) &&
            !/^>\s+/.test(lines[i].trim()) &&
            !/^[-*•]\s+/.test(lines[i].trim()) &&
            !/^\d+[.)]\s+/.test(lines[i].trim()) &&
            !/^[-=─═]{3,}$/.test(lines[i].trim())
        ) {
            paraLines.push(lines[i].trim());
            i++;
        }

        blocks.push(
            <p key={`p-${startIdx}`} className="text-[13.5px] leading-relaxed text-foreground/90 my-1.5 first:mt-0 last:mb-0">
                {renderInline(paraLines.join(' '))}
            </p>
        );
    }

    return <div className="space-y-1">{blocks}</div>;
}
