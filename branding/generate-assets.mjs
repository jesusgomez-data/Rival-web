/**
 * RIVALFIT — Official Brand Asset Generator (v2.0 · 2026)
 * ========================================================
 * Generates 100% pure-vector SVG logos (zero <text> font dependencies — renders
 * identically on Windows, macOS, iOS, Android, Linux, Figma, Illustrator & print)
 * and exports high-resolution PNG counterparts into branding/logos_png/ using sharp.
 *
 * Run: node branding/generate-assets.mjs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logosSvgDir = path.join(__dirname, 'logos');
const logosPngDir = path.join(__dirname, 'logos_png');

fs.mkdirSync(logosSvgDir, { recursive: true });
fs.mkdirSync(logosPngDir, { recursive: true });

// ─── 1. ICONIC RIVAL "R" EMBLEM (Original bbox: x=100..420 [w=320], y=70..442 [h=372], center=(260, 256))
// RF-080: la silueta es la oficial; el acabado añade volumen con dos degradados.
const FINISH = {
    '#EF4444': ['rfBody', '#FF5B54', '#E12D2D'],
    '#DC2626': ['rfFold', '#C92222', '#A31515'],
};
function paint(color) {
    const finish = FINISH[color];
    if (!finish) return { fill: color, def: '' };
    const [id, from, to] = finish;
    return {
        fill: `url(#${id})`,
        def: `<linearGradient id="${id}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`,
    };
}
function rEmblemPaths(primary = '#EF4444', depth = '#DC2626') {
    const body = paint(primary);
    const fold = paint(depth);
    return `
    <defs>${body.def}${fold.def}</defs>
    <path d="M160 100H280C360 100 390 160 390 210C390 280 340 310 290 310H220L280 412H360L290 310H300C340 310 420 280 420 190C420 110 360 70 260 70H130L100 442H180L160 100Z" fill="${body.fill}"/>
    <path d="M160 100L145 310H220L235 100H160Z" fill="${fold.fill}"/>`;
}

/** Icono cuadrado a sangre para sistemas que recortan ellos la forma (maskable, iOS, Android). */
function squareIcon(scale, background = true) {
    const rect = background ? `<rect width="512" height="512" fill="url(#rfTile)"/>` : '';
    return `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${TILE_DEF}${rect}
  <g transform="translate(256, 256) scale(${scale}) translate(-256, -255)">${appIconArt()}
  </g>
</svg>`;
}

const TILE_DEF = '<defs><radialGradient id="rfTile" cx="0.5" cy="0.38" r="0.7"><stop offset="0" stop-color="#1D1D22"/><stop offset="1" stop-color="#09090B"/></radialGradient></defs>';

/** Composición oficial del icono: emblema y «FIT». */
function appIconArt() {
    return `
  <g transform="translate(256, 206) scale(0.84) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  ${renderVectorWord('FIT', { x: 256, y: 392, height: 68, tracking: 16, fill: '#FFFFFF', italic: false, align: 'center' })}`;
}

// ─── 2. PURE GEOMETRIC VECTOR GLYPHS (Chakra Petch Inspired Angular Display, 100u height, -10° italic shear)
// Each glyph is designed on a 0..100 vertical grid (top=0, bottom=100) with crisp 22u stroke weight & chamfered corners.
const GLYPHS = {
    R: {
        w: 78,
        d: 'M0 0H56L72 16V44L56 58H48L74 100H49L26 58H22V100H0V0ZM22 18V41H47L51 37V22L47 18H22Z',
    },
    I: {
        w: 24,
        d: 'M0 0H24V100H0V0Z',
    },
    V: {
        w: 80,
        d: 'M0 0H24L40 68L56 0H80L52 100H28L0 0Z',
    },
    A: {
        w: 80,
        d: 'M26 0H54L80 100H56L51 78H29L24 100H0L26 0ZM33 59H47L40 24L33 59Z',
    },
    L: {
        w: 66,
        d: 'M0 0H22V80H66V100H0V0Z',
    },
    F: {
        w: 66,
        d: 'M0 0H66V20H22V42H56V61H22V100H0V0Z',
    },
    T: {
        w: 72,
        d: 'M0 0H72V20H47V100H25V20H0V0Z',
    },
};

/**
 * Renders a word using pure vector <path> glyphs.
 * @param {string} word - e.g. "RIVAL" or "FIT"
 * @param {object} opts - { x, y, height, tracking, fill, italic, align }
 */
function renderVectorWord(word, { x = 0, y = 0, height = 64, tracking = 8, fill = '#FFFFFF', italic = true, align = 'left' }) {
    const scale = height / 100;
    const letters = word.split('');
    const totalRawWidth =
        letters.reduce((acc, ch) => acc + GLYPHS[ch].w, 0) + tracking * Math.max(0, letters.length - 1);
    const totalWidth = totalRawWidth * scale;

    let startX = x;
    if (align === 'center') startX = x - totalWidth / 2;
    else if (align === 'right') startX = x - totalWidth;

    let cursor = 0;
    const paths = letters.map((ch) => {
        const g = GLYPHS[ch];
        const gx = cursor;
        cursor += g.w + tracking;
        return `<path transform="translate(${gx.toFixed(2)}, 0)" d="${g.d}" fill="${fill}" fill-rule="evenodd" clip-rule="evenodd"/>`;
    });

    // SkewX(-10deg) around vertical midpoint (y=50 in glyph space) so centered alignment stays optically dead-center
    const skewTransform = italic ? ` translate(${(50 * Math.tan((10 * Math.PI) / 180) * scale).toFixed(2)}, 0) skewX(-10)` : '';

    return `<g transform="translate(${startX.toFixed(2)}, ${y.toFixed(2)})${skewTransform} scale(${scale.toFixed(4)})">${paths.join('')}</g>`;
}

// ─── 3. BUILD ALL 13 OFFICIAL SVG VARIANTS ────────────────────────────────────

const svgs = {
    // 1. Standalone R Emblem — Mathematically centered in 512x512 (scale=1.05 -> 336x390.6, center at 256,256)
    'logo-icon.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(256, 256) scale(1.05) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
</svg>`,
    },

    // 2. App / Favicon / PWA Icon (512x512 rounded dark tile + R emblem + crisp vector FIT)
    'logo-app-icon.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${TILE_DEF}
  <rect width="512" height="512" rx="112" fill="url(#rfTile)"/>
  <rect x="4" y="4" width="504" height="504" rx="108" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="2"/>${appIconArt()}
</svg>`,
    },

    // 3. Primary Stacked Lockup (Transparent, for Dark Mode / Dark Surfaces)
    'logo-primary.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#FFFFFF', italic: true, align: 'center' })}
  ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#EF4444', italic: false, align: 'center' })}
</svg>`,
    },

    // 4. Primary Stacked Lockup — Light Mode (Transparent, #0F172A Slate-900 RIVAL)
    'logo-primary-light.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#0F172A', italic: true, align: 'center' })}
  ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#DC2626', italic: false, align: 'center' })}
</svg>`,
    },

    // 5. Stacked Lockup on Dark Surface (#09090B)
    'logo-dark-bg.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="64" fill="#09090B"/>
  <rect x="2" y="2" width="508" height="508" rx="62" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="2"/>
  <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#FFFFFF', italic: true, align: 'center' })}
  ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#EF4444', italic: false, align: 'center' })}
</svg>`,
    },

    // 6. Stacked Lockup on Light Surface (#FFFFFF)
    'logo-light-bg.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="512" height="512" rx="64" fill="#FFFFFF"/>
  <rect x="2" y="2" width="508" height="508" rx="62" stroke="#E2E8F0" stroke-width="2"/>
  <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#0F172A', italic: true, align: 'center' })}
  ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#DC2626', italic: false, align: 'center' })}
</svg>`,
    },

    // 7. Horizontal Lockup — Transparent for Dark Surfaces (640x160)
    'logo-horizontal.svg': {
        pngWidth: 1280,
        pngHeight: 320,
        content: `<svg width="640" height="160" viewBox="0 0 640 160" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(76, 80) scale(0.34) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  <rect x="152" y="28" width="2" height="104" rx="1" fill="#EF4444" fill-opacity="0.45"/>
  ${renderVectorWord('RIVAL', { x: 176, y: 34, height: 64, tracking: 8, fill: '#FFFFFF', italic: true, align: 'left' })}
  <rect x="176" y="108" width="92" height="26" rx="4" fill="#EF4444"/>
  ${renderVectorWord('FIT', { x: 222, y: 114, height: 14, tracking: 24, fill: '#FFFFFF', italic: false, align: 'center' })}
</svg>`,
    },

    // 8. Horizontal Lockup — Transparent for Light Surfaces (640x160)
    'logo-horizontal-light.svg': {
        pngWidth: 1280,
        pngHeight: 320,
        content: `<svg width="640" height="160" viewBox="0 0 640 160" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(76, 80) scale(0.34) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  <rect x="152" y="28" width="2" height="104" rx="1" fill="#DC2626" fill-opacity="0.35"/>
  ${renderVectorWord('RIVAL', { x: 176, y: 34, height: 64, tracking: 8, fill: '#0F172A', italic: true, align: 'left' })}
  <rect x="176" y="108" width="92" height="26" rx="4" fill="#DC2626"/>
  ${renderVectorWord('FIT', { x: 222, y: 114, height: 14, tracking: 24, fill: '#FFFFFF', italic: false, align: 'center' })}
</svg>`,
    },

    // 9. Horizontal Lockup on Dark Banner (#09090B)
    'logo-horizontal-dark.svg': {
        pngWidth: 1280,
        pngHeight: 320,
        content: `<svg width="640" height="160" viewBox="0 0 640 160" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="640" height="160" rx="24" fill="#09090B"/>
  <rect x="1" y="1" width="638" height="158" rx="23" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="2"/>
  <g transform="translate(92, 80) scale(0.34) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
  </g>
  <rect x="168" y="28" width="2" height="104" rx="1" fill="#EF4444" fill-opacity="0.45"/>
  ${renderVectorWord('RIVAL', { x: 192, y: 34, height: 64, tracking: 8, fill: '#FFFFFF', italic: true, align: 'left' })}
  <rect x="192" y="108" width="92" height="26" rx="4" fill="#EF4444"/>
  ${renderVectorWord('FIT', { x: 238, y: 114, height: 14, tracking: 24, fill: '#FFFFFF', italic: false, align: 'center' })}
</svg>`,
    },

    // 10. Pure Vector Wordmark — Dark Surfaces (520x120)
    'logo-wordmark.svg': {
        pngWidth: 1040,
        pngHeight: 240,
        content: `<svg width="520" height="120" viewBox="0 0 520 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${renderVectorWord('RIVAL', { x: 24, y: 22, height: 76, tracking: 8, fill: '#FFFFFF', italic: true, align: 'left' })}
  ${renderVectorWord('FIT', { x: 310, y: 22, height: 76, tracking: 8, fill: '#EF4444', italic: true, align: 'left' })}
</svg>`,
    },

    // 11. Pure Vector Wordmark — Light Surfaces (520x120)
    'logo-wordmark-light.svg': {
        pngWidth: 1040,
        pngHeight: 240,
        content: `<svg width="520" height="120" viewBox="0 0 520 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  ${renderVectorWord('RIVAL', { x: 24, y: 22, height: 76, tracking: 8, fill: '#0F172A', italic: true, align: 'left' })}
  ${renderVectorWord('FIT', { x: 310, y: 22, height: 76, tracking: 8, fill: '#DC2626', italic: true, align: 'left' })}
</svg>`,
    },

    // 12. Monochrome White (1-color for apparel, dark gear, laser engraving, watermarks)
    'logo-mono-white.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#FFFFFF', 'rgba(255,255,255,0.72)')}
  </g>
  ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#FFFFFF', italic: true, align: 'center' })}
  ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#FFFFFF', italic: false, align: 'center' })}
</svg>`,
    },

    // 13. Monochrome Black (1-color for print, stamps, light apparel, contracts)
    'logo-mono-black.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#09090B', '#27272A')}
  </g>
  ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#09090B', italic: true, align: 'center' })}
  ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#09090B', italic: false, align: 'center' })}
</svg>`,
    },

    // 14. Animated Splash Mark (Pure vector paths + CSS entrance choreography)
    'logo-animated.svg': {
        pngWidth: 1024,
        pngHeight: 1024,
        content: `<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      @keyframes revealMark {
        0%   { opacity: 0; transform: translateY(14px) scale(0.94); }
        100% { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes revealWord {
        0%, 35% { opacity: 0; transform: translateY(12px); }
        100%    { opacity: 1; transform: translateY(0); }
      }
      @keyframes revealSub {
        0%, 55% { opacity: 0; }
        100%    { opacity: 1; }
      }
      .rf-mark { transform-origin: 256px 170px; animation: revealMark 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      .rf-word { animation: revealWord 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      .rf-sub  { animation: revealSub 1.1s ease-out forwards; }
    </style>
  </defs>
  <g class="rf-mark">
    <g transform="translate(256, 170) scale(0.72) translate(-260, -256)">${rEmblemPaths('#EF4444', '#DC2626')}
    </g>
  </g>
  <g class="rf-word">
    ${renderVectorWord('RIVAL', { x: 256, y: 334, height: 74, tracking: 8, fill: '#FFFFFF', italic: true, align: 'center' })}
  </g>
  <g class="rf-sub">
    ${renderVectorWord('FIT', { x: 256, y: 428, height: 38, tracking: 38, fill: '#EF4444', italic: false, align: 'center' })}
  </g>
</svg>`,
    },
};

async function buildAll() {
    // Clean stray UUID PNGs if present
    for (const existing of fs.readdirSync(logosPngDir)) {
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(existing)) {
            try {
                fs.unlinkSync(path.join(logosPngDir, existing));
                console.log(`Removed stray file: logos_png/${existing}`);
            } catch {
                // Ignored in sandbox; cleaned via git rm
            }
        }
    }

    for (const [filename, spec] of Object.entries(svgs)) {
        const svgPath = path.join(logosSvgDir, filename);
        const pngName = filename.replace(/\.svg$/, '.png');
        const pngPath = path.join(logosPngDir, pngName);

        fs.writeFileSync(svgPath, spec.content.trim() + '\n', 'utf8');

        await sharp(Buffer.from(spec.content))
            .resize(spec.pngWidth, spec.pngHeight)
            .png({ compressionLevel: 9 })
            .toFile(pngPath);

        console.log(`✓ ${filename} -> logos_png/${pngName} (${spec.pngWidth}x${spec.pngHeight})`);
    }

    // Sync live app favicon & PWA icons from pure-vector logo-app-icon.svg
    const rootDir = path.join(__dirname, '..');
    const appIconSvg = svgs['logo-app-icon.svg'].content.trim() + '\n';
    fs.writeFileSync(path.join(rootDir, 'app', 'icon.svg'), appIconSvg, 'utf8');
    fs.writeFileSync(path.join(rootDir, 'public', 'logo.svg'), appIconSvg, 'utf8');
    fs.writeFileSync(path.join(rootDir, 'public', 'logo_transparent.svg'), svgs['logo-primary.svg'].content.trim() + '\n', 'utf8');

    const png = (svg, size, file) =>
        sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(file);

    await png(appIconSvg, 192, path.join(rootDir, 'public', 'icon-192.png'));
    await png(appIconSvg, 512, path.join(rootDir, 'public', 'icon-512.png'));
    await png(squareIcon(0.8), 512, path.join(rootDir, 'public', 'icon-maskable-512.png'));
    await png(squareIcon(1), 180, path.join(rootDir, 'public', 'apple-touch-icon.png'));
    console.log('✓ Synced public/ icons');

    // Android: icono clásico, redondo y capa frontal del icono adaptable (zona segura: 66 de 108 dp)
    const res = path.join(rootDir, 'android', 'app', 'src', 'main', 'res');
    const circle = Buffer.from('<svg width="512" height="512"><circle cx="256" cy="256" r="256"/></svg>');
    const round = await sharp(await sharp(Buffer.from(squareIcon(0.86))).png().toBuffer())
        .composite([{ input: circle, blend: 'dest-in' }])
        .png()
        .toBuffer();
    for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
        const dir = path.join(res, `mipmap-${density}`);
        if (!fs.existsSync(dir)) continue;
        await png(appIconSvg, size, path.join(dir, 'ic_launcher.png'));
        await sharp(round).resize(size, size).png().toFile(path.join(dir, 'ic_launcher_round.png'));
        await png(squareIcon(0.63, false), Math.round(size * 2.25), path.join(dir, 'ic_launcher_foreground.png'));
    }
    console.log('✓ Synced Android launcher icons');
}

buildAll().catch((err) => {
    console.error('Error generating brand assets:', err);
    process.exit(1);
});
