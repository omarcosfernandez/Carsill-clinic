import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    // Fotos provisórias do Pexels; trocar pelas fotos da clínica quando chegarem.
    remotePatterns: [{ protocol: "https", hostname: "images.pexels.com", pathname: "/photos/**", search: "" }],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
