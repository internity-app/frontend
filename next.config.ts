import type { NextConfig } from "next";

const backendApiUrl = process.env.BACKEND_API_URL || "http://140.245.108.151/api";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendApiUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;
