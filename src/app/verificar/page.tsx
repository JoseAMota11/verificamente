import type { Metadata } from "next";
import { connection } from "next/server";
import { VerificationDesk } from "@/components/verification/VerificationDesk";
import { ACADEMIC_PRESENTATION } from "@/lib/analysis/academic-presentation";
import { describeLiveAnalysis } from "@/lib/analysis/live-mode";

export const metadata: Metadata = { title: "Verificar" };

export default async function VerifyPage() {
  // Rendered per request so the mode notice matches what this server does now, not what it did at build time.
  await connection();
  return (
    <VerificationDesk
      liveAnalysis={ACADEMIC_PRESENTATION ? null : describeLiveAnalysis()}
      submissionDisabled={ACADEMIC_PRESENTATION}
    />
  );
}
