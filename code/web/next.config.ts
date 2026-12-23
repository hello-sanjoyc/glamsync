import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

const apiUrl = process.env.API_INTERNAL_URL || "http://127.0.0.1:4003";

const contentSecurityPolicy = [
    "default-src 'self'",

    // JavaScript
    `script-src 'self' 'unsafe-inline' ${isProduction ? "" : "'unsafe-eval'"}`,

    // CSS and TailwindCSS
    "style-src 'self' 'unsafe-inline'",

    // Images and Google profile pictures
    "img-src 'self' data: blob: https://lh3.googleusercontent.com",

    // Fonts
    "font-src 'self' data:",

    // REST API, WebSocket and other network requests
    `connect-src 'self' ${
        isProduction
            ? (process.env.NEXT_PUBLIC_API_URL ?? "")
            : "http://localhost:4003 ws://localhost:*"
    }`,

    // Media
    "media-src 'self' blob:",

    // Web workers
    "worker-src 'self' blob:",

    // Security restrictions
    "object-src 'none'",
    "base-uri 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",

    // Force HTTPS in production
    ...(isProduction ? ["upgrade-insecure-requests"] : []),
]
    .join("; ")
    .replace(/\s{2,}/g, " ")
    .trim();

const securityHeaders = [
    {
        key: "X-Content-Type-Options",
        value: "nosniff",
    },
    {
        key: "X-Frame-Options",
        value: "DENY",
    },
    {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin",
    },
    {
        key: "X-DNS-Prefetch-Control",
        value: "off",
    },
    {
        key: "X-Permitted-Cross-Domain-Policies",
        value: "none",
    },
    {
        key: "Cross-Origin-Opener-Policy",
        value: "same-origin",
    },
    {
        key: "Cross-Origin-Resource-Policy",
        value: "same-origin",
    },
    {
        key: "Permissions-Policy",
        value: [
            "camera=()",
            "microphone=()",
            "geolocation=()",
            "accelerometer=()",
            "gyroscope=()",
            "magnetometer=()",
            "autoplay=()",
            "payment=()",
            "usb=()",
            "browsing-topics=()",
        ].join(", "),
    },
    {
        key: "Content-Security-Policy",
        value: contentSecurityPolicy,
    },
    ...(isProduction
        ? [
              {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000",
              },
          ]
        : []),
];

const nextConfig: NextConfig = {
    // =========================================================
    // CORE CONFIGURATION
    // =========================================================

    reactStrictMode: true,

    poweredByHeader: false,

    productionBrowserSourceMaps: false,

    generateEtags: true,

    compress: true,

    trailingSlash: false,

    // =========================================================
    // TYPESCRIPT
    // =========================================================

    typescript: {
        ignoreBuildErrors: false,
    },

    // =========================================================
    // IMAGE OPTIMIZATION
    // =========================================================

    images: {
        formats: ["image/avif", "image/webp"],

        deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],

        imageSizes: [32, 48, 64, 96, 128, 256, 384],

        qualities: [60, 75, 85, 90],

        minimumCacheTTL: 86400,

        dangerouslyAllowSVG: false,

        dangerouslyAllowLocalIP: false,

        maximumRedirects: 2,

        remotePatterns: [
            {
                protocol: "https",
                hostname: "lh3.googleusercontent.com",
                port: "",
                pathname: "/**",
            },

            // Add your trusted CDN or S3 storage domain.
            // {
            //     protocol: "https",
            //     hostname: "storage.example.com",
            //     port: "",
            //     pathname: "/uploads/**",
            // },
        ],
    },

    // =========================================================
    // SECURITY HEADERS
    // =========================================================

    async headers() {
        return [
            {
                source: "/:path*",
                headers: securityHeaders,
            },
        ];
    },

    // =========================================================
    // DEVELOPMENT API REVERSE PROXY
    // Used when NEXT_PUBLIC_API_URL is a relative path (e.g. /api/v1).
    // When it is an absolute URL (e.g. http://localhost:4003), the browser
    // calls the Fastify server directly and this rewrite is unused.
    // Production API routing is handled by Nginx.
    // =========================================================

    async rewrites() {
        if (isProduction) {
            return [];
        }

        return [
            {
                source: "/api/v1/:path*",
                destination: `${apiUrl}/api/v1/:path*`,
            },
        ];
    },
};

export default nextConfig;
