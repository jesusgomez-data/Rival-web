# SOLID en un proyecto real: refactor de `VideoProcessor` (RivalFit)

Guía de estudio. Explica qué hicimos, en qué orden, por qué y cómo comprobamos que no rompimos nada.

Tiene dos fases: **primero el refactor** (secciones 3 a 7, sin cambiar el comportamiento) y **después los arreglos** (sección 8).

---

## 1. Para qué sirve este código

En el feed de RivalFit, al pulsar **descargar** en una foto o un vídeo, la app:

1. Carga el logo y la fuente.
2. Pinta la marca de agua `rivalfit.app` (cambia de esquina cada 5 segundos).
3. En vídeos, lo regraba fotograma a fotograma, con su audio, y añade una cortinilla de 3 segundos.
4. Ofrece compartirlo (móvil) o lo descarga (escritorio).

Todo esto lo hacía **una sola clase** de 438 líneas: `app/dashboard/stories/VideoProcessor.ts`. Solo la usa `app/dashboard/FeedPost.tsx`.

## 2. Qué es una "clase Dios"

Una clase que sabe y hace demasiado. No se define por el número de líneas, sino por el número de **motivos distintos para cambiarla**.

La pregunta útil es: *"¿quién me pediría un cambio aquí?"*

| Petición posible | ¿Tocaba `VideoProcessor`? |
|---|---|
| Diseño: "cambiad la marca de agua" | Sí |
| Producto: "cambiad el texto al compartir" | Sí |
| Bug en Safari al grabar vídeo | Sí |
| "Añadid soporte para GIF" | Sí |
| "El logo ahora se carga de otra URL" | Sí |

Cinco personas distintas editando el mismo archivo: cada cambio puede romper los otros cuatro.

### Por qué elegimos esta clase

Había otras clases grandes (`GlobalPassService`, `WODCompletionsService`), pero **ningún archivo las importa**. Refactorizar código que no se ejecuta no permite comprobar que sigue funcionando.

## 3. El proceso, paso a paso

El orden importa tanto como el resultado.

**Paso 1. Medir antes de tocar.** Ejecutamos typecheck (sin errores), tests (39/39) y lint (limpio). Si algo falla después, sabemos que lo causamos nosotros.

**Paso 2. Guardar el original y crear una rama** (`refactor/solid-video-processor`). El original sirve para comparar.

**Paso 3. Listar responsabilidades.** Leímos la clase y anotamos qué hace cada método:

| Método original | Responsabilidad | Destino |
|---|---|---|
| `loadAssets` | Cargar recursos | `BrandAssets` |
| `drawWatermarkSync`, `drawOutroSequence` | Aspecto de la marca | `BrandRenderer` |
| `processImage` | Marcar imágenes | `ImageBrandingProcessor` |
| `processVideo`, `getSupportedMimeType` | Regrabar vídeo | `VideoBrandingProcessor` |
| `downloadBlob` | Entregar el archivo | `MediaDelivery` |
| `processMedia` (el `if`) | Decidir quién procesa | `MediaBrandingService` |

**Paso 4. Definir los contratos** (interfaces) antes que las clases.

**Paso 5. Mover el código sin cambiar su comportamiento.** Esta es la regla de oro de refactorizar: se cambia la *estructura*, no lo que *hace*. Los bugs que vimos se anotan (sección 8) y se arreglan aparte.

**Paso 6. Mantener la misma puerta de entrada.** `VideoProcessor.processMedia` y `VideoProcessor.downloadBlob` siguen existiendo, así que `FeedPost.tsx` no se modificó.

**Paso 7. Verificar** (sección 6).

## 4. Antes y después

Así quedó al terminar el refactor, antes de arreglar bugs.

### Antes

```
VideoProcessor (438 líneas, todo estático)
├── loadAssets()            carga
├── processMedia()          decisión
├── processImage()          imagen
├── processVideo()          vídeo + audio + grabación
├── getSupportedMimeType()  formatos
├── downloadBlob()          compartir y descargar
├── drawWatermarkSync()     diseño
└── drawOutroSequence()     diseño
```

### Después

```
FeedPost.tsx
     │  (misma llamada que antes)
     ▼
VideoProcessor.ts  ── solo construye y conecta las piezas
     │
     ├── MediaBrandingService ──► LogoProvider ◄── BrandAssets
     │          │
     │          └──► MediaProcessor[]
     │                   ├── VideoBrandingProcessor ──► Watermark, Outro
     │                   └── ImageBrandingProcessor ──► Watermark
     │                                                    ▲
     │                                        BrandRenderer (implementa ambas)
     │
     └── MediaDelivery
```

| Archivo | Líneas | Único motivo para cambiarlo |
|---|---|---|
| `VideoProcessor.ts` | 25 | Cambia cómo se conectan las piezas |
| `media/contracts.ts` | 28 | Cambia un contrato |
| `media/BrandAssets.ts` | 36 | Cambia cómo se cargan logo o fuente |
| `media/BrandRenderer.ts` | 133 | Cambia el diseño de la marca |
| `media/ImageBrandingProcessor.ts` | 37 | Cambia el tratamiento de imágenes |
| `media/VideoBrandingProcessor.ts` | 200 | Cambia la técnica de grabación |
| `media/MediaDelivery.ts` | 40 | Cambia cómo se entrega el archivo |
| `media/MediaBrandingService.ts` | 19 | Cambia la coordinación |

Las **5 clases con lógica** son `BrandAssets`, `BrandRenderer`, `ImageBrandingProcessor`, `VideoBrandingProcessor` y `MediaDelivery`. `MediaBrandingService` es un coordinador pequeño.

El total de líneas **sube** un poco. Es normal: SOLID no busca menos código, sino que cada cambio tenga un sitio claro.

## 5. Los cinco principios, con nuestro código

### S: Responsabilidad única (Single Responsibility)

> Una clase debe tener un solo motivo para cambiar.

**Antes:** `downloadBlob` (compartir archivos) vivía junto a `drawOutroSequence` (animación).

**Después:** `MediaDelivery` no sabe qué es un canvas; `BrandRenderer` no sabe qué es `navigator.share`.

**Ojo:** responsabilidad única no significa "un método por clase". Marca de agua y cortinilla son dos métodos en `BrandRenderer` porque las pide la misma persona (diseño) y cambian juntas.

### O: Abierto/Cerrado (Open/Closed)

> Abierto a extensión, cerrado a modificación.

**Antes:** para añadir un formato había que editar el `if`:

```ts
if (mediaType === 'video' || mediaType.includes('video')) {
    return this.processVideo(mediaUrl, onProgress);
} else {
    return this.processImage(mediaUrl);
}
```

**Después:** el coordinador busca quién sabe hacerlo y no cambia nunca:

```ts
const processor = this.processors.find(p => p.supports(mediaType));
return processor.process(mediaUrl, onProgress);
```

Para soportar GIF: se crea `GifBrandingProcessor` y se añade a la lista en `VideoProcessor.ts`, **antes** del de imagen. `MediaBrandingService` no se toca.

### L: Sustitución de Liskov (Liskov Substitution)

> Cualquier implementación debe poder usarse donde se espera el contrato, sin sorpresas.

```ts
export interface MediaProcessor {
    supports(mediaType: string): boolean;
    process(mediaUrl: string, onProgress?: ProgressCallback): Promise<Blob>;
}
```

El coordinador trata igual al de vídeo y al de imagen: ambos reciben una URL y devuelven un `Blob`. No pregunta `if (processor instanceof ...)`. En los tests usamos procesadores falsos y funciona igual.

El de imagen ignora `onProgress`. Es válido porque el parámetro es **opcional** en el contrato: quien llama no puede depender de recibir avisos. Si el contrato los garantizara, esto sí violaría Liskov.

**Límite:** aquí Liskov se nota poco porque no hay herencia. Además, el de imagen acepta *cualquier* tipo, así que el orden de la lista importa. Está comentado en el código.

### I: Segregación de interfaces (Interface Segregation)

> No obligues a una clase a depender de métodos que no usa.

Podríamos haber hecho una interfaz `Branding` con `drawWatermark` y `playOutro`. El procesador de imágenes habría dependido de una cortinilla que nunca usa. En su lugar hay dos:

```ts
export interface Watermark { drawWatermark(ctx, width, height): void; }
export interface Outro     { playOutro(ctx, width, height): Promise<void>; }
```

`ImageBrandingProcessor` pide solo `Watermark`. `VideoBrandingProcessor` pide las dos. `BrandRenderer` implementa ambas.

### D: Inversión de dependencias (Dependency Inversion)

> Depende de abstracciones, no de implementaciones concretas.

**Antes:** el vídeo llamaba directamente a `this.drawWatermarkSync(...)`.

**Después:** recibe las piezas por el constructor (**inyección de dependencias**):

```ts
export class VideoBrandingProcessor implements MediaProcessor {
    constructor(
        private readonly watermark: Watermark,
        private readonly outro: Outro
    ) {}
}
```

Las clases concretas solo se crean en un lugar, `VideoProcessor.ts` (se llama *composition root*):

```ts
const assets = new BrandAssets();
const renderer = new BrandRenderer(assets);
```

**Ganancia práctica:** ahora se puede probar con dobles. Antes no había ningún test de esta clase.

**Límite:** los procesadores siguen usando `document` y `MediaRecorder` directamente. Abstraer también el navegador añadiría mucho código para poco beneficio. SOLID es una herramienta, no una obligación absoluta.

### Un detalle extra: la cortinilla

Antes, la función de la cortinilla recibía la grabadora y la detenía ella misma. Es decir, el *diseño* controlaba la *grabación*. Ahora solo avisa cuando termina:

```ts
this.outro.playOutro(ctx, canvas.width, canvas.height).then(stopRecorder);
```

## 6. Cómo comprobamos que funciona igual

| Comprobación | Resultado |
|---|---|
| Typecheck | Sin errores |
| Tests | 48/48 (39 que ya había y 9 nuevos) |
| Lint de los archivos nuevos y modificados | Sin avisos |
| Imagen, código original contra nuevo en Chrome sin ventana | Idéntica byte a byte (con el reloj fijado) |
| Vídeo de 3 s, original contra nuevo | Mismo formato, resolución, duración (5,97 s) y audio; marca y cortinilla iguales a la vista |

El vídeo no puede ser idéntico byte a byte porque se graba en tiempo real: hubo 147 fotogramas frente a 149.

**No comprobado:** Safari ni móviles reales, el menú de compartir real, ni un `next build` completo.

**Lección:** los tests con dobles demuestran que las piezas se entienden entre sí. La comparación en un navegador real demuestra que el resultado es el mismo. Hacen falta las dos cosas.

Los tests están en `tests/media-processing.test.ts`. Para ejecutarlos: `npm test`.

## 7. Cuándo NO hacer esto

- Si el código es pequeño y no va a cambiar, ocho archivos son peor que uno.
- No crees interfaces "por si acaso". Las de aquí se usan hoy (en la composición o en los tests).
- No refactorices y arregles bugs en el mismo cambio: si algo falla, no sabrás cuál fue la causa.

## 8. Fase 2: arreglar los bugs que ya existían

Los anotamos durante el refactor y los arreglamos **después**, con este método:

1. Escribir un test que describa el comportamiento correcto.
2. Verlo **fallar** (si no falla, no prueba nada).
3. Arreglar.
4. Verlo pasar.

| # | Bug | Arreglo | Dónde |
|---|---|---|---|
| 1 | Un vídeo de 100 s fallaba por un límite fijo de 90 s | El límite es de 30 s **sin avanzar** | `recordingGuards.ts` |
| 2 | Archivo `.mp4` con contenido WebM | La extensión sale del tipo real | `fileExtension.ts`, `FeedPost.tsx` |
| 3 | Imagen cargando para siempre si fallaba `toBlob` | `reject` en vez de `throw` | `ImageBrandingProcessor.ts` |
| 4 | `<video>` y audio sin liberar al fallar | Una sola limpieza en un `finally` | `VideoBrandingProcessor.ts` |
| 5 | Vídeo congelado al cambiar de pestaña | Pausar al ocultar, reanudar al volver | `recordingGuards.ts`, `BrandRenderer.ts` |

### Qué enseña cada uno

**Bug 3.** Un `throw` dentro de un callback no llega a la promesa que lo envuelve:

```ts
// Antes: la promesa no termina nunca
return new Promise((resolve) => {
    canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else throw new Error("Canvas toBlob failed");
    });
});
// Después: (resolve, reject) y  else reject(new Error(...))
```

**Bug 4.** En vez de limpiar en cada salida posible, cada recurso apunta cómo liberarse al crearse:

```ts
const cleanups: Array<() => void> = [];
try {
    return await this.record(finalUrl, cleanups, onProgress);
} finally {
    cleanups.reverse().forEach(cleanup => cleanup());
}
```

**Bug 1.** El problema no era el número 90, sino la pregunta. "¿Ha tardado mucho?" depende de la duración del vídeo; "¿sigue avanzando?" no.

**Bugs 1 y 5 y SOLID.** La vigilancia del tiempo y de la pestaña son responsabilidades propias. Por eso van en `recordingGuards.ts` y se prueban sin grabar ningún vídeo. Aun así, `VideoBrandingProcessor` creció de 200 a 244 líneas: es el siguiente candidato a dividir.

### Comprobado en Chrome sin ventana (original contra arreglado)

| Prueba | Original | Arreglado |
|---|---|---|
| Vídeo de 100 s | Falla a los 90 s | Termina en 103 s |
| Pestaña oculta 5 s (vídeo de 6 s) | Se congela y pierde los segundos 3 a 5 | Conserva los segundos 0 a 5 |
| Vídeo inexistente | Queda 1 `<video>` en la página | Quedan 0 |

Los bugs 2 y 3 se comprueban solo con tests. Estado final: typecheck sin errores, **55/55 tests**, lint sin avisos y la imagen sigue idéntica byte a byte.

**No comprobado:** Safari, móviles reales ni `next build`. El bug 5 conviene probarlo en un teléfono.

## 9. Ejercicios para practicar

1. **(S)** Explica en voz alta el único motivo de cambio de cada clase. Si usas la palabra "y", revísala.
2. **(Tests)** Deshaz el arreglo del bug 3, ejecuta `npm test`, mira cómo falla y vuelve a ponerlo.
3. **(O)** Añade un `GifBrandingProcessor` (puede ser falso, que solo devuelva el archivo). Comprueba que no necesitas tocar `MediaBrandingService`.
4. **(D)** Crea una `ChristmasWatermark` que implemente `Watermark` y cámbiala en `VideoProcessor.ts`.
5. **(Reto)** `VideoBrandingProcessor` es la clase más grande. ¿Separarías la mezcla de audio en un `AudioCapture`? Argumenta a favor y en contra antes de hacerlo.

## 10. Ver los cambios tú mismo

```bash
# Ver el archivo original
git show main:app/dashboard/stories/VideoProcessor.ts

# Ver los archivos nuevos
ls app/dashboard/stories/media
```

Cambios en la rama `refactor/solid-video-processor`, **sin push ni despliegue**.
