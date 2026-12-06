import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Photography is the product here: allow a higher quality step for hero-scale images.
    qualities: [75, 82],
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
