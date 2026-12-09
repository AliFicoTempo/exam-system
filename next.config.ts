import type { NextConfig } from "next";

const reportRuntimeAssets = [
  "./node_modules/@sparticuz/chromium/bin/**/*",
  "./node_modules/playwright-core/browsers.json",
];

const nextConfig: NextConfig = {
  serverExternalPackages: ["argon2", "pg", "playwright-core", "@sparticuz/chromium"],
  outputFileTracingIncludes: {
    "/api/exam/\\[attemptId\\]/finish": reportRuntimeAssets,
    "/api/results/\\[attemptId\\]": reportRuntimeAssets,
    "/api/admin/participants/\\[attemptId\\]/report": reportRuntimeAssets,
  },
  allowedDevOrigins: ["172.21.123.132"],
};

export default nextConfig;