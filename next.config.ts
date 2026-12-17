import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  images: {
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  async redirects() {
    // Redirect heredado para tráfico antiguo (se recomienda migrar a Vercel Domains/Redirects).
    // Solo se activa cuando ENABLE_LEGACY_REDIRECTS="true" para no interferir en Local ni Staging.
    if (process.env.ENABLE_LEGACY_REDIRECTS !== "true") {
      return [];
    }

    return [
      {
        source: "/the-sund-blend",
        has: [
          {
            type: "host",
            value: "linkni.adesarrolloweb.com",
          },
        ],
        destination: "https://linkni.mx/the-sund-blend",
        permanent: true, // HTTP 301
      },
    ];
  },
};

export default nextConfig;
