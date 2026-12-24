import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: false,
  // Pin the workspace root so .next/standalone/server.js is emitted here even
  // when a parent directory also contains a lockfile.
  turbopack: { root: path.resolve(__dirname) },
};

export default nextConfig;
