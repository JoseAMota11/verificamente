/**
 * Academic presentation lock. While true, this build serves prepared content only: the analysis route is wired
 * with no live processing, the verification form cannot submit, and no environment variable or credential can
 * turn either back on. It is a committed constant on purpose. The live implementation is preserved; set this to
 * false (and restore the deployment services in vercel.json) to develop or publish it again.
 */
export const ACADEMIC_PRESENTATION: boolean = true;
