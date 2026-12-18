import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose", "bcryptjs"],
  experimental: {
    middlewareClientMaxBodySize: "30mb",
  },
};

export default nextConfig;
