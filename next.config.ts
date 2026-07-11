import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://140.245.108.151:8000/api/:path*",
      },
    ];
  },
};

export default nextConfig;
