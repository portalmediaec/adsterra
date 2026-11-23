import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  async rewrites() {
    return {
      beforeFiles: [],
      // IndexNow protocol: key must be publicly reachable at /{key}.txt
      afterFiles: [
        {
          source: "/:keyfile",
          destination: "/api/indexnow-key/:keyfile",
        },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
