import { expect, it } from "vitest";
import { canonicalInstagramReel } from "@/lib/media/instagram-url";
import { validateAnalyzeRequest } from "@/lib/validation/analyze-request";

const canonical = "https://www.instagram.com/reels/Dfv1Bkcs0Ls";

it.each([
  "https://www.instagram.com/reels/Dfv1Bkcs0Ls",
  "https://www.instagram.com/reels/Dfv1Bkcs0Ls/",
  "https://www.instagram.com/reel/Dfv1Bkcs0Ls/",
  "https://instagram.com/reel/Dfv1Bkcs0Ls",
  "https://www.instagram.com/reel/Dfv1Bkcs0Ls/?igsh=tracking#fragment",
])("canonicalizes the same publication from %s", (value) => {
  expect(canonicalInstagramReel(value)).toBe(canonical);
});

it.each([
  "http://www.instagram.com/reel/Dfv1Bkcs0Ls",
  "https://user@www.instagram.com/reel/Dfv1Bkcs0Ls",
  "https://www.instagram.com:444/reel/Dfv1Bkcs0Ls",
  "https://m.instagram.com/reel/Dfv1Bkcs0Ls",
  "https://instagram.com.evil.test/reel/Dfv1Bkcs0Ls",
  "https://www.instagram.com/p/Dfv1Bkcs0Ls",
  "https://www.instagram.com/tv/Dfv1Bkcs0Ls",
  "https://www.instagram.com/reel/Dfv1/extra",
  "https://www.instagram.com/reel/dfv%2F1",
  "https://www.instagram.com/reel/",
  "https://www.instagram.com/stories/user/1",
  "not a url",
])("does not accept %s", (value) => {
  expect(canonicalInstagramReel(value)).toBeNull();
});

it("accepts the validated /reels/ publication path in the shared request validator", () => {
  expect(validateAnalyzeRequest({ platform: "instagram", inputType: "url", content: canonical }).ok).toBe(true);
  expect(validateAnalyzeRequest({ platform: "tiktok", inputType: "url", content: canonical }).ok).toBe(false);
  expect(validateAnalyzeRequest({ platform: "instagram", inputType: "url", content: "https://www.instagram.com/reelz/A" }).ok).toBe(false);
});
