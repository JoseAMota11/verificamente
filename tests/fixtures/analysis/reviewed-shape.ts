// Synthetic shape exercising fixture integrity. These fields are not review or permission records.
export const fixtureEvidence = { evidenceVersion: "synthetic-fixture-version", criteria: [] };

export const syntheticFixture = {
  id: "synthetic-library-example",
  platform: "tiktok",
  canonicalUrl: "https://www.tiktok.com/@synthetic_fixture_test/video/0000000000",
  content: "The test library has three shelves.",
  extraction: "manual",
  authorization: { status: "authorized", provenance: "Synthetic test case", permissionRef: "test-only" },
  review: { status: "approved", reviewedAt: "2026-01-01", reviewRef: "test-only" },
  reviewedResult: { evidenceVersion: fixtureEvidence.evidenceVersion, claims: [] },
};
