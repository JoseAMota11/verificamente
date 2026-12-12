/**
 * The one switch for live analysis on Vercel. It is off unless the server environment says exactly
 * `HOSTED_LIVE_ANALYSIS=enabled`, and the credential-free demo restriction always wins. Setting it is the
 * operator's acknowledgement of platform access, media rights, provider terms and B05 for that deployment.
 */
export function hostedLiveRequested(env: Record<string, string | undefined> = process.env): boolean {
  return !!env.VERCEL && env.VERIFICAMENTE_DEMO_ONLY !== "1" && env.HOSTED_LIVE_ANALYSIS === "enabled";
}
