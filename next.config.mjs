import webpackFresh from "dsp-shared/webpackFresh";
import sharedHeaders from "dsp-shared/securityHeaders";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // A response must not say which framework is behind it.
  poweredByHeader: false,
  // The six security headers of all the apps (dsp-shared/securityHeaders): https only, no content-type guessing, no framing, short referrer, no camera/microphone/location, and a Content-Security-Policy that lets the page load only from IMS itself (IMS makes no outside request).
  async headers() {
    return [{ source: "/:path*", headers: sharedHeaders.securityHeaders({ dev: process.env.NODE_ENV !== "production" }) }];
  },
  // dsp-shared (the code the intranet, ESS and IMS share) is TypeScript source, so Next must compile it as part of this app.
  transpilePackages: ["dsp-shared"],
  // Webpack must re-read dsp-shared on every build: Next caches node_modules by package version and dsp-shared keeps one version across commits, so a cached build (Vercel's) went on serving old shared code (dsp-shared/webpackFresh).
  webpack: (config) => webpackFresh.keepSharedFresh(config),
  // Keep TypeORM and pg as Node server externals so webpack does not bundle optional unused DB drivers (@sap/hana-client, etc.).
  serverExternalPackages: ["typeorm", "pg", "reflect-metadata"],
  // The SAP GUI installation guides (PDF) are read from disk by their route at run time, so the host must carry them with that route.
  outputFileTracingIncludes: { "/api/sap-gui/guide/[version]": ["./assets/sap-gui-guides/**/*"] },
};

export default nextConfig;
