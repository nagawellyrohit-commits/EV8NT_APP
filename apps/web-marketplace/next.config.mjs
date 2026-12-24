/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    '@ev8nt/contracts',
    '@ev8nt/design-tokens',
    '@ev8nt/report-specs',
    '@ev8nt/venue-engine',
  ],
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js'],
      '.mjs': ['.mts', '.mjs'],
    };
    return config;
  },
};

export default nextConfig;
