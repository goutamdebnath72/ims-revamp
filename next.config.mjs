/** @type {import('next').NextConfig} */
const nextConfig = {
  // dsp-shared (the code the intranet, ESS and IMS share) is TypeScript source, so Next must compile it as part of this app.
  transpilePackages: ["dsp-shared"],
};

export default nextConfig;
