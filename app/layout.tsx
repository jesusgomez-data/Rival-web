import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "./ThemeContext";
import { LanguageProvider } from "./LanguageContext";
import Script from "next/script";
import InstallAppPrompt from "@/components/pwa/InstallAppPrompt";
import VersionChecker from "@/components/VersionChecker";
import JGStudioTracker from "@/components/analytics/JGStudioTracker";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
  preload: true,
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
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Evita el flash blanco al abrir la app (PWA/cold start): el fondo
            negro por defecto vive en globals.css, pero ese CSS tarda en
            llegar por red. Este estilo inline se aplica en el primer
            pintado, sin esperar ninguna descarga. */}
        <style dangerouslySetInnerHTML={{ __html: `html,body{background:#000}` }} />
        {/* Fuentes SIN bloquear el primer render: preconnect + inyección por JS
            (un stylesheet inyectado por script nunca bloquea el pintado) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var l = document.createElement('link');
                l.rel = 'stylesheet';
                l.href = 'https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Outfit:wght@100..900&display=swap';
                document.head.appendChild(l);
              })();
            `
          }}
        />
        <noscript>
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&family=Outfit:wght@100..900&display=swap"
          />
        </noscript>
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
        className={`${inter.variable} ${outfit.variable} antialiased bg-background text-foreground transition-colors duration-300`}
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
        <Script id="registrar-visita" strategy="afterInteractive">
          {`
            (async function registrarVisita() {
              const supabaseUrl = 'https://qxgfijtibracrrlhceeo.supabase.co';
              const supabaseAnonKey = 'sb_publishable_SAujRd5vtbNvHU4pxJj5Kw_iEvTbs8w';
              const projectId = '0d72a9bb-fa95-418b-9f44-e4684f97ab7e';
              try {
                const resGet = await fetch(supabaseUrl + '/rest/v1/proyectos?id=eq.' + projectId + '&select=visitas', {
                  headers: { 'apikey': supabaseAnonKey, 'Authorization': 'Bearer ' + supabaseAnonKey }
                });
                const data = await resGet.json();
                let visitasActuales = parseInt(data[0].visitas || "0");
                await fetch(supabaseUrl + '/rest/v1/proyectos?id=eq.' + projectId, {
                  method: 'PATCH',
                  headers: { 
                    'apikey': supabaseAnonKey, 
                    'Authorization': 'Bearer ' + supabaseAnonKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                  },
                  body: JSON.stringify({ visitas: (visitasActuales + 1).toString() })
                });
              } catch(e) {}
            })();
          `}
        </Script>
      </body>
    </html>
  );
}
