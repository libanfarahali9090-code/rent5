import type { NextConfig } from "next";
const config: NextConfig = {
  // Going back to a page seen in the last 30 seconds is instant. Saving anything clears this.
  experimental: { staleTimes: { dynamic: 30 } },
  async redirects() {
    return [["/register", "/signup"], ["/forgot-password", "/forgot"], ["/list-property", "/listings/new"], ["/profile", "/dashboard"]]
      .map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] }];
  },
};
export default config;
