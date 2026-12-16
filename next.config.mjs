/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/presentacion", destination: "/presentacion/index.html" }];
  },
};
export default nextConfig;
