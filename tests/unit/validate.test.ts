import { describe, expect, it } from "vitest";
import { checkInput } from "../../src/components/verification/validate";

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
