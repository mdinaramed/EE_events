import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow large file uploads in development
  experimental: {
    serverActions: {
      bodySizeLimit: "250mb",
    },
  },
};

export default nextConfig;
