import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A stray ~/package-lock.json otherwise makes Turbopack treat the home
  // directory as the workspace root, so the dev server hangs scanning it
  turbopack: {
    root: __dirname,
  },
  images: {
    // Listing photos are uploaded to Cloudinary by the backend
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
