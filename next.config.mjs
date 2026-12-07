import webpackFresh from "dsp-shared/webpackFresh";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // dsp-shared (the code the intranet, ESS and IMS share) is TypeScript source, so Next must compile it as part of this app.
  transpilePackages: ["dsp-shared"],
  // Webpack must re-read dsp-shared on every build: Next caches node_modules by package version and dsp-shared keeps one version across commits, so a cached build (Vercel's) went on serving old shared code (dsp-shared/webpackFresh).
  webpack: (config) => webpackFresh.keepSharedFresh(config),
  // Keep TypeORM and pg as Node server externals so webpack does not bundle optional unused DB drivers (@sap/hana-client, etc.).
  serverExternalPackages: ["typeorm", "pg", "reflect-metadata"],
};

export default nextConfig;
