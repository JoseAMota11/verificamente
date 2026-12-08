import { describe, expect, it } from "vitest";
import { checkInput } from "../../src/components/verification/validate";
import { MAX_TEXT_LENGTH, MAX_URL_LENGTH, validateAnalyzeRequest } from "@/lib/validation/analyze-request";

describe("checkInput", () => {
  it.each([
    ["tiktok", "https://www.tiktok.com/@cuenta/video/123"],
    ["instagram", "https://www.instagram.com/reel/abc/"],
    ["whatsapp", "Texto de un mensaje reenviado."],
  ] as const)("accepts a well-formed %s input", (platform, value) => {
    expect(checkInput(platform, value)).toEqual({ ok: true });
  });

  it.each([
    ["tiktok", "", "Pega el enlace"],
    ["tiktok", "no es un enlace", "no parece un enlace"],
    ["tiktok", "https://vm.tiktok.com/ZM123/", "acortados"],
    ["tiktok", "https://www.instagram.com/reel/abc/", "no es de TikTok"],
    ["tiktok", "http://www.tiktok.com/@cuenta/video/1", "no es de TikTok"],
    ["instagram", "https://tiktok.com.example.org/x", "no es de Instagram"],
    ["whatsapp", "   ", "Pega el texto"],
    ["whatsapp", "https://chat.whatsapp.com/abc", "no un enlace"],
  ] as const)("rejects %s input %j", (platform, value, fragment) => {
    const check = checkInput(platform, value);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.message).toContain(fragment);
  });
});

describe("authoritative request validation", () => {
  const urlRequest = (content: string) => ({ platform: "tiktok", inputType: "url", content });

  it.each([
    "https://user:password@www.tiktok.com/@a/video/1",
    "https://@www.tiktok.com/@a/video/1",
    "https://www.tiktok.com@other.example/@a/video/1",
    "https://www.tiktok.com.other.example/@a/video/1",
    "https://www%2etiktok.com/@a/video/1",
    "https://www.tiktok.com:443/@a/video/1",
    "https://www.tiktok.com./@a/video/1",
    "https://www.tiktok.com\\@a/video/1",
    "https://www.tiktok.com/@a",
    "https://www.tiktok.com/@a/video/abc",
    "https://www.tiktok.com/@a/VIDEO/1",
    "https://www.tiktok.com/@a/video/1/extra",
    "https://www.tiktok.com/other/../@a/video/1",
    "https://www.tiktok.com/@a/video/1?q=%zz",
    "https://www.tiktok.com/@a/video/1\n1",
    "https://www.tiktok.com/t/short/",
  ])("rejects unsafe or unsupported URL %s in both entry points", (url) => {
    const result = validateAnalyzeRequest(urlRequest(url));
    expect(result).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(checkInput("tiktok", url)).toMatchObject({ ok: false });
  });

  it.each([
    ["instagram", "https://instagram.com/accounts/login/"],
    ["instagram", "https://www.instagram.com/stories/account/12345/"],
    ["whatsapp", "https://www.instagram.com/reel/abc/"],
    ["unsupported", "https://www.instagram.com/reel/abc/"],
  ])("rejects invalid URL inputs for %s", (platform, content) => {
    expect(validateAnalyzeRequest({ platform, inputType: "url", content }))
      .toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });

  it.each(["tiktok", "instagram", "whatsapp"])("preserves the supplied manual text for %s", (platform) => {
    expect(validateAnalyzeRequest({ platform, inputType: "text", content: "  Un texto.  " }))
      .toEqual({ ok: true, request: { platform, inputType: "text", content: "  Un texto.  " } });
  });

  it.each([null, [], { platform: "whatsapp", inputType: "text", content: 1 },
    { platform: "whatsapp", inputType: "text", content: "Texto \ud83d" },
    { platform: "tiktok", inputType: "example", exampleId: "../local" },
    { platform: "tiktok", inputType: "example", exampleId: "known", content: "extra" },
    { platform: "tiktok", inputType: "example", exampleId: "known", mode: "ai" },
  ])("rejects malformed or overposted payload %j", (input) => {
    expect(validateAnalyzeRequest(input)).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });

  it.each([
    ["tiktok", "url", "https://www.tiktok.com/@a/video/1?x=", MAX_URL_LENGTH],
    ["whatsapp", "text", "", MAX_TEXT_LENGTH],
  ] as const)("checks the exact %s %s size boundary before trimming", (platform, inputType, prefix, limit) => {
    const content = prefix.padEnd(limit, "x");
    expect(validateAnalyzeRequest({ platform, inputType, content })).toMatchObject({ ok: true });
    const result = validateAnalyzeRequest({ platform, inputType, content: content + " " });
    expect(result).toMatchObject({ ok: false, error: { code: "INPUT_TOO_LONG" } });
    expect(checkInput(platform, content + " ")).toMatchObject({ ok: false });
  });
});
