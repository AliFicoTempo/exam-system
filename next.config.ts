import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["argon2", "pg"],
  allowedDevOrigins: ["172.21.123.132"],
};

export default nextConfig;