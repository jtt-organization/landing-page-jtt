// Next.js configuration: standalone output for the container image and security headers
import type { NextConfig } from "next";

// --- Security Headers ---

// No CSP yet: it needs a pass over the inline scripts and the live case previews first
const securityHeaders = [
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Self-contained server with only the traced dependencies, copied into the image
  output: "standalone",
  experimental: {
    // Run PostCSS/Tailwind transforms in worker threads instead of child
    // processes. The default ('childProcesses') relies on a loopback TCP
    // connection that sandboxed/firewalled build environments block, causing
    // Turbopack to panic with "Failed to write app endpoint /page".
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
};

export default nextConfig;
