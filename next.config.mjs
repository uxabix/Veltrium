/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["@electric-sql/pglite", "pg"],
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push("pg");
    }
    return config;
  },
};

export default nextConfig;
