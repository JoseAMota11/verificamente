import type { IconName } from "@/components/ui/Icon";
import type { Platform } from "@/types/analysis";

export const platformMeta: Record<Platform, { name: string; kind: string; icon: IconName }> = {
  tiktok: { name: "TikTok", kind: "Video · enlace", icon: "video-vertical" },
  instagram: { name: "Instagram", kind: "Video · enlace", icon: "video-square" },
  whatsapp: { name: "WhatsApp", kind: "Mensaje · texto copiado", icon: "message" },
};

export const platforms = Object.keys(platformMeta) as Platform[];
