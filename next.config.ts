import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  // Redirigimos nuestra ruta enmascarada al motor nativo
  async rewrites() {
    return [
      {
        source: '/linkni-opt',
        destination: '/_next/image',
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/the-sund-blend',
        has: [
          {
            type: 'host',
            value: 'linkni.adesarrolloweb.com',
          },
        ],
        destination: 'https://linkni.mx/the-sund-blend',
        permanent: true, // HTTP 301
      },
    ];
  },
};

export default nextConfig;