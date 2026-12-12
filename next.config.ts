import type { NextConfig } from "next";

const demoOnly = process.env.VERIFICAMENTE_DEMO_ONLY === "1";

const nextConfig: NextConfig = {
  // Keep the repository's existing AGENTS.md canonical.
  agentRules: false,
  // Do not advertise the framework in response headers.
  poweredByHeader: false,
  // Bake only this non-secret restriction into the Amplify artifact.
  env: {
    VERIFICAMENTE_DEMO_ONLY: demoOnly ? "1" : "",
  },
  // On Vercel the native tools run in the transcription service, never inside the application's functions.
  ...(demoOnly || process.env.VERCEL ? {
    outputFileTracingExcludes: {
      "/*": ["./local/**/*", "./tools/media-acquisition/**/*", "./tools/transcription/**/*"],
    },
  } : {}),
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
