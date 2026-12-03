/** @type {import('next').NextConfig} */
const nextConfig = {
  // dsp-shared (the code the intranet, ESS and IMS share) is TypeScript source, so Next must compile it as part of this app.
  transpilePackages: ["dsp-shared"],
  // Keep TypeORM and pg as Node server externals so webpack does not bundle optional unused DB drivers (@sap/hana-client, etc.).
  serverExternalPackages: ["typeorm", "pg", "reflect-metadata"],
};

export default nextConfig;
