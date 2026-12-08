export type IconName =
  | "introduce" | "contrast" | "understand" | "video-vertical" | "video-square" | "message"
  | "st-supported" | "st-partial" | "st-unsupported" | "st-insufficient"
  | "link" | "source" | "external" | "example" | "learn" | "guide" | "privacy" | "info"
  | "alert" | "reset" | "arrow-right" | "arrow-down" | "chevron-down" | "menu" | "close";

/** Decorative glyph from the original sprite in /public/icons.svg. Always pair with visible text. */
export function Icon({ name, className = "icon" }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  );
}
