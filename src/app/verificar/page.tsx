import type { Metadata } from "next";
import { VerificationDesk } from "@/components/verification/VerificationDesk";

export const metadata: Metadata = { title: "Verificar" };

export default function VerifyPage() {
  return <VerificationDesk />;
}
