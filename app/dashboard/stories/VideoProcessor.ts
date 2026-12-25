"use client";

/**
 * Punto de entrada del procesado de medios (marca de agua + descarga).
 * Aquí solo se construyen las piezas y se conectan; la lógica vive en ./media.
 */
import { BrandAssets } from "./media/BrandAssets";
import { BrandRenderer } from "./media/BrandRenderer";
import { ImageBrandingProcessor } from "./media/ImageBrandingProcessor";
import { MediaBrandingService } from "./media/MediaBrandingService";
import { MediaDelivery } from "./media/MediaDelivery";
import { VideoBrandingProcessor } from "./media/VideoBrandingProcessor";

const assets = new BrandAssets();
const renderer = new BrandRenderer(assets);
const service = new MediaBrandingService(assets, [
    new VideoBrandingProcessor(renderer, renderer),
    new ImageBrandingProcessor(renderer), // por defecto: siempre la última
]);
const delivery = new MediaDelivery();

export const VideoProcessor = {
    processMedia: service.process.bind(service),
    downloadBlob: delivery.deliver.bind(delivery),
};
