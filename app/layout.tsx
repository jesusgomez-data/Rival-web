import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Barlow_Condensed, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./ThemeContext";
import { LanguageProvider } from "./LanguageContext";
import InstallAppPrompt from "@/components/pwa/InstallAppPrompt";
import VersionChecker from "@/components/VersionChecker";
import JGStudioTracker from "@/components/analytics/JGStudioTracker";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-ui",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-display",
  weight: ["600", "700", "800", "900"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono-hud",
  weight: ["400", "500", "700", "800"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
});


export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#000000",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://rivalfit.app"),
  title: "Rival Fit | El Futuro del Fitness 2026",
  description: "La primera red social creada para la mentalidad del 1%. Registra tus progresos, compite globalmente y accede a gimnasios de élite.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "RivalFit",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Rival Fit | Face Yourself. Conquer All.",
    description: "Únete a la elite del fitness. Registra, compite y evoluciona en la red social definitiva para atletas.",
    url: "https://rivalfit.app",
    siteName: "Rival Fit",
    images: [
      {
        url: "/assets/hero-cinematic.png",
        width: 1200,
        height: 630,
        alt: "Rival Fit App",
      },
    ],
    locale: "es_ES",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rival Fit | El Futuro del Fitness",
    description: "Competencia real, progreso real.",
    images: ["/assets/hero-cinematic.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${barlowCondensed.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Evita el flash al abrir la app respetando el tema guardado (oscuro o claro) */}
        <style dangerouslySetInnerHTML={{ __html: `html,body{background:#000}html[data-theme="light"],html[data-theme="light"] body{background:#fff}` }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('rival_theme') || 'dark';
                  document.documentElement.setAttribute('data-theme', theme);
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  } else {
                    document.documentElement.classList.remove('dark');
                  }
                } catch (e) {}
              })();
            `
          }}
        />
      </head>
      <body
        className="font-sans antialiased bg-background text-foreground transition-colors duration-300"
        suppressHydrationWarning
      >
        <LanguageProvider>
          <ThemeProvider>
            {children}
            <InstallAppPrompt />
            <VersionChecker />
            <JGStudioTracker />
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
