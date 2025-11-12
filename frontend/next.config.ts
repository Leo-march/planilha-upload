/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    // Força o uso do Webpack, não Turbopack
    config.cache = false; 
    return config;
  },
};

module.exports = nextConfig;
