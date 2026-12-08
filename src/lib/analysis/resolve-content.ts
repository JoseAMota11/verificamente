import type { AnalyzeRequest } from "../validation/analyze-request";
import type { validateReviewedFixtures } from "./reviewed-fixtures";

type ReviewedFixtures = NonNullable<ReturnType<typeof validateReviewedFixtures>>;

export function resolveReviewedContent(request: AnalyzeRequest, fixtures: ReviewedFixtures) {
  return fixtures.find((fixture) => {
    if (fixture.platform !== request.platform) return false;
    switch (request.inputType) {
      case "example": return fixture.id === request.exampleId;
      case "url": return fixture.canonicalUrl === request.content;
      case "text": return fixture.content === request.content.trim();
    }
  });
}
