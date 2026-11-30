import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@trce/shared'],
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;
