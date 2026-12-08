// Presentation types mirroring the logical contract in TECHNICAL_SPEC.md §4.
// E03 replaces these with Zod-inferred types (single source of truth) without
// changing their shape.

export type Platform = "tiktok" | "instagram" | "whatsapp";

export type ClaimStatus = "SUPPORTED" | "PARTIAL" | "UNSUPPORTED" | "INSUFFICIENT_EVIDENCE";

export type UnsupportedReason = "contradicted" | "not_supported_by_consulted_evidence";

export type ClaimAnalysis = {
  id: string;
  originalText: string;
  topic: "anxiety" | "depression";
  status: ClaimStatus;
  unsupportedReason: UnsupportedReason | null;
  explanation: string;
  evidenceIds: string[];
};

export type AnalysisSummary = {
  totalClaims: number;
  evaluatedClaims: number;
  supported: number;
  partial: number;
  unsupported: number;
  insufficientEvidence: number;
  unsupportedPercentage: number | null;
  coveragePercentage: number | null;
};

export type SourceReference = {
  id: string;
  title: string;
  organization: string;
  url: string;
};

export type AnalysisResult = {
  status: "completed";
  mode: "demo" | "ai";
  inputOrigin: "example" | "transcript" | "text";
  summary: AnalysisSummary;
  claims: ClaimAnalysis[];
  sources: SourceReference[];
  evidenceVersion: string;
};
