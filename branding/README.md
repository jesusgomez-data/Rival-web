# RivalFit — Brand Kit & Sistema de Diseño Oficial (v2.0 · 2026)

Repositorio central de identidad visual, logotipos vectoriales, tokens cromáticos, tipografía y reglas de interfaz de **RivalFit**.

---

## Estructura de la Carpeta `branding/`

| Ruta | Descripción |
|---|---|
| `brand-guide.html` | **Brand Book interactivo v2.0** (ábrelo en cualquier navegador; incluye conmutador Modo Oscuro / Modo Claro, descarga de logos y copia de colores en un clic). |
| `colors.css` | Variables CSS oficiales (`--rf-*`) sincronizadas con `app/globals.css` para Modo Oscuro y Modo Claro (`[data-theme="light"]`). |
| `tokens.json` | Especificación estructurada W3C / Figma Tokens con paleta dual, escala tipográfica, geometría y catálogo de activos. |
| `generate-assets.mjs` | Generador reproducible en Node + `sharp` que construye los 14 SVGs 100% vectoriales (sin etiquetas `<text>` dependientes del sistema), exporta los 14 PNGs `@2x` y sincroniza los iconos de la app (`app/icon.svg`, `public/logo.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png`). |
| `logos/` | **14 logotipos maestros en SVG puro** (`<path>` geométricos, cero dependencia de fuentes instaladas). |
| `logos_png/` | **14 logotipos exportados en PNG de alta resolución** (`1024×1024`, `1280×320`, `1040×240`) con transparencia real. |
| `RivalFit_Presentacion_Ventas.pptx` | Presentación comercial B2B para centros y boxes. |

---

## Catálogo Oficial de Logotipos (`logos/` y `logos_png/`)

1. **`logo-primary.svg` / `.png`** — Versión vertical principal transparente para fondos oscuros.
2. **`logo-primary-light.svg` / `.png`** — Versión vertical transparente para fondos claros (`#0F172A` + `#DC2626`).
3. **`logo-dark-bg.svg` / `.png`** — Versión vertical sobre contenedor oscuro (`#09090B`).
4. **`logo-light-bg.svg` / `.png`** — Versión vertical sobre contenedor blanco (`#FFFFFF`).
5. **`logo-horizontal.svg` / `.png`** — Versión horizontal transparente para barras de navegación y cabeceras oscuras.
6. **`logo-horizontal-light.svg` / `.png`** — Versión horizontal transparente para cabeceras claras, facturas, contratos y PDFs.
7. **`logo-horizontal-dark.svg` / `.png`** — Banner horizontal sobre superficie oscura (`#09090B`).
8. **`logo-app-icon.svg` / `.png`** — Icono cuadrado redondeado oficial para iOS, Android, PWA y Favicon.
9. **`logo-icon.svg` / `.png`** — Emblema «R» aislado y centrado ópticamente en lienzo `512×512`.
10. **`logo-wordmark.svg` / `.png`** — Logotipo tipográfico puro para fondos oscuros.
11. **`logo-wordmark-light.svg` / `.png`** — Logotipo tipográfico puro para fondos claros.
12. **`logo-mono-white.svg` / `.png`** — Versión monocromática blanca (1 tinta) para serigrafía textil, material deportivo y marcas de agua.
13. **`logo-mono-black.svg` / `.png`** — Versión monocromática negra (1 tinta) para grabado láser, sellos e impresión B/N.
14. **`logo-animated.svg` / `.png`** — Versión animada en SVG puro para pantallas de carga.

---

## Identidad Tipográfica Oficial

- **Titulares & Display (`--font-heading`)**: `Chakra Petch` (`500`, `600`, `700`, Normal & Italic, `uppercase`).
- **Interfaz & Cuerpo (`--font-sans`)**: `Space Grotesk` (`400`, `500`, `600`, `700`).
- **Datos & Telemetría (`--font-mono`)**: `JetBrains Mono` (`400`, `500`, `700`, `800`, `tabular-nums`).

---

## Regeneración Automática de Activos

Desde la raíz de `Rival-web`:

```bash
node branding/generate-assets.mjs
```
