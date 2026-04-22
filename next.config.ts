import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/doc3mb9if/image/upload/**",
      },
    ],
  },
};

export default nextConfig;
