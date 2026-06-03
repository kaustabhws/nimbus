import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      // UploadThing-hosted files
      { protocol: "https", hostname: "*.ufs.sh" },
      { protocol: "https", hostname: "utfs.io" },
      // Clerk avatars
      { protocol: "https", hostname: "img.clerk.com" },
    ],
  },
  // Prisma's query engine must not be bundled by Turbopack/Webpack.
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
