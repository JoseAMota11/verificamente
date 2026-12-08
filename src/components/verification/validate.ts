import type { Platform } from "@/types/analysis";

// Client-side pre-validation for immediate, accessible feedback only.
// The server schema (E03) remains authoritative; keep the two aligned.

const hosts: Record<"tiktok" | "instagram", string[]> = {
  tiktok: ["tiktok.com", "www.tiktok.com", "m.tiktok.com"],
  instagram: ["instagram.com", "www.instagram.com"],
};
const shortLinkHosts = ["vm.tiktok.com", "vt.tiktok.com", "instagr.am", "bit.ly", "t.co", "tinyurl.com", "goo.gl"];

export type InputCheck = { ok: true } | { ok: false; message: string };

export function checkInput(platform: Platform, raw: string): InputCheck {
  const value = raw.trim();

  if (platform === "whatsapp") {
    if (!value) return { ok: false, message: "Pega el texto del mensaje que quieres revisar." };
    if (/^https?:\/\/\S+$/i.test(value)) {
      return { ok: false, message: "Para WhatsApp, pega el texto del mensaje, no un enlace." };
    }
    return { ok: true };
  }

  const name = platform === "tiktok" ? "TikTok" : "Instagram";
  if (!value) return { ok: false, message: `Pega el enlace del video de ${name}.` };

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, message: `Esto no parece un enlace. Copia la dirección completa del video desde ${name}.` };
  }
  const host = url.hostname.toLowerCase();
  if (shortLinkHosts.includes(host)) {
    return { ok: false, message: "No seguimos enlaces acortados. Copia la dirección completa del video desde la aplicación." };
  }
  if (url.protocol !== "https:" || !hosts[platform].includes(host)) {
    return { ok: false, message: `Este enlace no es de ${name}. Copia la dirección completa del video desde la aplicación.` };
  }
  return { ok: true };
}
