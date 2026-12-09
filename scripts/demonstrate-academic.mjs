import console from "node:console";
import process from "node:process";

if (process.argv.length !== 3 || process.argv[2] !== "--authorized") {
  console.error("Usage: node --conditions=react-server scripts/demonstrate-academic.mjs --authorized");
  process.exitCode = 1;
} else {
  const { runAcademicDemonstration } = await import("../src/lib/analysis/verify-content.ts");
  const { requestGeminiAnalysis } = await import("../src/lib/providers/gemini-analysis.ts");
  const { ProviderError } = await import("../src/lib/providers/analysis-provider.ts");
  try {
    const result = await runAcademicDemonstration(requestGeminiAnalysis);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error instanceof ProviderError ? error.code : "DEMONSTRATION_FAILED");
    process.exitCode = 1;
  }
}
