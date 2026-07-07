/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // Fix for Anthropic SDK Node.js modules
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        os: false,
        stream: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },

  // Allow images from external domains
  images: {
    domains: [
      "ycpbfhwtbyjfvilftxlj.supabase.co",
      "api.alquran.cloud",
    ],
  },

  // Anthropic SDK server only
  experimental: {
    serverComponentsExternalPackages: ["@anthropic-ai/sdk"],
  },
};

module.exports = nextConfig;
