import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    proxyClientMaxBodySize: "60mb",
  },
  serverExternalPackages: ["@napi-rs/canvas", "pdf-parse"],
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
