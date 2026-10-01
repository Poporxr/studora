import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  logging: { incomingRequests: false },
  experimental: {
    proxyClientMaxBodySize: "60mb",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/doc3mb9if/image/upload/**",
      },
      {
        protocol: "https",
        hostname: "file.studora.com.ng",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
