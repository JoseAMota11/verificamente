/* eslint-disable @next/next/no-img-element -- static, hand-authored SVG illustrations; next/image adds no value */

const sizes = {
  hero: [560, 460],
  verification: [480, 360],
  anxiety: [480, 360],
  depression: [480, 360],
  "self-diagnosis": [480, 360],
  guidance: [480, 360],
  "empty-state": [480, 360],
  "responsible-use": [480, 360],
} as const;

export type IllustrationName = keyof typeof sizes;

/** Original project illustration. Decorative by default (alt=""); pass alt only when it adds information. */
export function Illustration({ name, className, alt = "" }: { name: IllustrationName; className?: string; alt?: string }) {
  const [width, height] = sizes[name];
  return <img className={className} src={`/illustrations/${name}.svg`} alt={alt} width={width} height={height} />;
}
