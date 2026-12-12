import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the repository's existing AGENTS.md canonical.
  agentRules: false,
  // Do not advertise the framework in response headers.
  poweredByHeader: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
