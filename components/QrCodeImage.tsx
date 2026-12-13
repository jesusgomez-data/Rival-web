"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Loader2 } from "lucide-react";

interface QrCodeImageProps {
    value: string;
    size?: number;
    alt?: string;
    className?: string;
    onDataUrl?: (url: string) => void;
}

export default function QrCodeImage({
    value,
    size = 320,
    alt = "Código QR",
    className = "w-52 h-52 block",
    onDataUrl,
}: QrCodeImageProps) {
    const [dataUrl, setDataUrl] = useState<string>("");

    useEffect(() => {
        let cancelled = false;
        if (!value) return;

        QRCode.toDataURL(value, {
            width: size,
            margin: 2,
            errorCorrectionLevel: "H",
            color: {
                dark: "#09090b",
                light: "#ffffff",
            },
        })
            .then((url) => {
                if (!cancelled) {
                    setDataUrl(url);
                    onDataUrl?.(url);
                }
            })
            .catch((err) => {
                console.error("Error generating QR code:", err);
            });

        return () => {
            cancelled = true;
        };
    }, [value, size]);

    if (!dataUrl) {
        return (
            <div className={`${className} flex items-center justify-center bg-white`}>
                <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
            </div>
        );
    }

    // eslint-disable-next-line @next/next/no-img-element
    return <img src={dataUrl} alt={alt} className={className} />;
}
