import type { Metadata } from "next";
import { VerificationDesk } from "@/components/verification/VerificationDesk";
import { listReviewedExamples } from "@/lib/analysis/demo";

export const metadata: Metadata = { title: "Verificar" };

export default function VerifyPage() {
  return <VerificationDesk examples={listReviewedExamples()} />;
}
