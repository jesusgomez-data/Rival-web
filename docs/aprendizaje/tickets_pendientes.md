# Tickets de los bugs de procesado de medios

Creados en TicketHub el 2026-12-25 como RF-065 a RF-069, en el mismo orden que abajo.
Los arreglos están en la rama `refactor/solid-video-processor`, sin publicar.
Archivos en `app/dashboard/stories/media/` salvo que se indique otra ruta.

---

## 1. La descarga de vídeos largos falla a los 90 s

- **Tipo / prioridad:** bug, alta
- **Causa:** límite fijo de 90 s sobre una grabación que va en tiempo real.
- **Reproducido:** vídeo de 100 s, error `Video processing timed out (90s limit)`.
- **Arreglo:** el límite pasa a ser de 30 s *sin avanzar* (`recordingGuards.ts`, `VideoBrandingProcessor.ts`).
- **Verificar:** descargar un vídeo de más de 90 s.

## 2. El archivo descargado puede tener la extensión equivocada

- **Tipo / prioridad:** bug, media
- **Causa:** `app/dashboard/FeedPost.tsx` ponía siempre `.mp4`, aunque se grabara en WebM.
- **Reproducido:** no; detectado leyendo el código.
- **Arreglo:** la extensión sale del tipo real del archivo (`fileExtension.ts`).
- **Verificar:** descargar un vídeo en un navegador que solo grabe WebM.

## 3. La descarga de una imagen puede quedarse cargando para siempre

- **Tipo / prioridad:** bug, media
- **Causa:** error lanzado dentro del callback de `canvas.toBlob`; la promesa no terminaba.
- **Reproducido:** con test (`tests/media-bugs.test.ts`).
- **Arreglo:** `reject` en lugar de `throw` (`ImageBrandingProcessor.ts`).

## 4. Fugas de memoria cuando falla el procesado de un vídeo

- **Tipo / prioridad:** bug, baja
- **Causa:** la limpieza solo ocurría si la grabación llegaba a detenerse.
- **Reproducido:** vídeo inexistente, quedaba un `<video>` oculto en la página.
- **Arreglo:** limpieza única en un `finally` (`VideoBrandingProcessor.ts`).

## 5. El vídeo se congela si cambias de pestaña mientras se procesa

- **Tipo / prioridad:** bug, alta
- **Causa:** el navegador deja de pintar pestañas ocultas, pero la grabación seguía.
- **Reproducido:** pestaña oculta 5 s en un vídeo de 6 s; se perdían los segundos 3 a 5.
- **Arreglo:** pausar y reanudar según la visibilidad (`recordingGuards.ts`, `VideoBrandingProcessor.ts`, `BrandRenderer.ts`).
- **Verificar:** en un móvil, iniciar la descarga, cambiar de app unos segundos y volver.
