import type { NextConfig } from "next";
import path from "node:path";

const backend = process.env.BACKEND_URL ?? "http://localhost:4000";
const config: NextConfig = {
  turbopack: { root: path.resolve(__dirname) },
  devIndicators: false,
  // Vercel doesn't resize images for a Next.js site set up as one of several services, so it serves the files as they are.
  images: { unoptimized: !!process.env.VERCEL },
  // On Vercel, vercel.json sends /api to the backend.
  async rewrites() { return process.env.VERCEL ? [] : [{ source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` }]; },
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }] }];
  },
};
export default config;
