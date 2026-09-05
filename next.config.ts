import type { NextConfig } from "next";

const backendApiUrl = process.env.BACKEND_API_URL;
if (!backendApiUrl) {
  throw new Error(
    "BACKEND_API_URL is not set. Buat file .env.local di root frontend dengan:\n" +
    'BACKEND_API_URL=http://140.245.108.151/api\n' +
    "Atau ganti dengan URL backend lokal kamu."
  );
}

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      {
        source: "/api/broadcasting/auth",
        destination: `${backendApiUrl.replace(/\/api$/, "")}/broadcasting/auth`,
      },
      {
        source: "/api/:path*",
        destination: `${backendApiUrl}/:path*`,
      },
      {
        source: "/storage/:path*",
        destination: `${backendApiUrl.replace(/\/api$/, "")}/storage/:path*`,
      },
    ];
  },
};

export default nextConfig;
