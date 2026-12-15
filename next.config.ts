import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';
import { withSentryConfig } from '@sentry/nextjs';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

const securityHeaders = [
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // (self) required: gyms page uses navigator.geolocation; stories/video use camera+mic
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(self), geolocation=(self)' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net https://unpkg.com https://challenges.cloudflare.com",
      "worker-src 'self' blob:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "img-src 'self' data: blob: https://images.unsplash.com https://ui-avatars.com https://api.dicebear.com https://ralskslspvskjqqgzbiv.supabase.co https://rivalfit.app https://randomuser.me https://lh3.googleusercontent.com https://*.mzstatic.com https://*.apple.com https://cdn.jsdelivr.net",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self' blob: data: https://*.supabase.co wss://*.supabase.co https://api.groq.com https://api.stripe.com https://api.resend.com https://cdn.jsdelivr.net https://unpkg.com https://*.ingest.de.sentry.io https://*.ingest.sentry.io https://*.sentry.io https://challenges.cloudflare.com https://nominatim.openstreetmap.org",
      "frame-src 'self' https://www.openstreetmap.org/ https://challenges.cloudflare.com",
      "frame-ancestors 'none'",
      "media-src 'self' https://*.supabase.co blob: data: https://*.apple.com https://*.itunes.apple.com https://assets.mixkit.co",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; '),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const headersList = [
      {
        source: '/(.*)',
        headers: securityHeaders,
      }
    ];

    // /_next/static ya lo cachea Next.js como immutable; no se sobrescribe.

    headersList.push({
      source: '/fonts/(.*)',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      ],
    });

    return headersList;
  },
  images: {
    // Use modern formats: AVIF first (best compression), then WebP
    formats: ['image/avif', 'image/webp'],
    // Cache optimized images for 1 week in browser
    minimumCacheTTL: 604800,
    // ui-avatars y dicebear devuelven SVG; next/image los bloquea por defecto.
    // Lo habilitamos de forma segura: servidos como attachment + CSP restrictivo,
    // y solo desde los dominios de avatares permitidos en remotePatterns.
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'ui-avatars.com',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
      },
      {
        protocol: 'https',
        hostname: 'ralskslspvskjqqgzbiv.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'rivalfit.app',
      },
      {
        protocol: 'https',
        hostname: 'randomuser.me',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'cdn.jsdelivr.net',
      },
    ],
  },
  serverExternalPackages: ['fluent-ffmpeg', '@ffmpeg-installer/ffmpeg'],
  experimental: {
    serverActions: {
      bodySizeLimit: '5mb',
    },
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
    // Tree-shake heavy packages — eliminates unused icons/components from bundle
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      'recharts',
      '@supabase/supabase-js',
      'date-fns',
    ],
  },
  // Reduce bundle by splitting vendor chunks more aggressively
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.optimization.splitChunks = {
        ...config.optimization.splitChunks,
        cacheGroups: {
          ...config.optimization.splitChunks?.cacheGroups,
          framerMotion: {
            name: 'framer-motion',
            test: /[\\/]node_modules[\\/]framer-motion[\\/]/,
            chunks: 'all',
            priority: 20,
          },
          supabase: {
            name: 'supabase',
            test: /[\\/]node_modules[\\/]@supabase[\\/]/,
            chunks: 'all',
            priority: 20,
          },
        },
      };
    }
    return config;
  },
  // Enable gzip/brotli compression on responses
  compress: true,
  // Production: remove console.logs for smaller JS bundle
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },
  typescript: {
    // Desde la auditoría 2026-10-22 el proyecto compila sin errores de tipos:
    // el build falla si se introduce uno nuevo, en vez de desplegarlo.
    ignoreBuildErrors: false,
  },
  reactStrictMode: true,
};

export default withSentryConfig(withNextIntl(nextConfig), {
  // Solo sube sourcemaps si estas variables existen en el entorno de build
  // (Vercel -> Settings -> Environment Variables). Sin SENTRY_AUTH_TOKEN,
  // el build sigue funcionando igual, simplemente no sube nada.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: true,
  widenClientFileUpload: true,
  webpack: {
    treeshake: { removeDebugLogging: true },
    automaticVercelMonitors: false,
  },
});
