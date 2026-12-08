import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Icon } from "../../src/components/ui/Icon";

const sprite = readFileSync(new URL("../../public/icons.svg", import.meta.url), "utf8");
const preview = readFileSync(new URL("../../design/e01/assets/icons.svg", import.meta.url), "utf8");

describe("icon sprite (Firefox ignores stylesheets inside externally referenced <use> sprites)", () => {
  it("contains no embedded stylesheet or class-based styling", () => {
    expect(sprite).not.toMatch(/<style\b/);
    expect(sprite).not.toMatch(/\bclass=/);
  });

  it("gives every stroked shape an explicit fill and stroke width", () => {
    const stroked = sprite.match(/<(path|circle|rect|line|polyline|ellipse)\b[^>]*stroke="currentColor"[^>]*>/g) ?? [];
    expect(stroked.length).toBeGreaterThan(0);
    for (const el of stroked) {
      expect(el).toMatch(/\sfill="/);
      expect(el).toMatch(/\sstroke-width="/);
    }
  });

  it("converts the former .s class to the full attribute set", () => {
    const converted = sprite.match(/fill="none" stroke="currentColor" stroke-width="1\.75" stroke-linecap="round" stroke-linejoin="round"/g) ?? [];
    expect(converted).toHaveLength(29);
  });

  it("keeps the four claim-status symbols and matches the archived design copy", () => {
    for (const id of ["st-supported", "st-partial", "st-unsupported", "st-insufficient"]) {
      expect(sprite).toContain(`id="i-${id}"`);
    }
    expect(preview).toBe(sprite);
  });
});

describe("Icon host svg", () => {
  it("has an intrinsic 24×24 viewBox, fallback size and stays hidden from assistive technology", () => {
    const markup = renderToStaticMarkup(<Icon name="source" />);
    expect(markup).toBe(
      '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><use href="/icons.svg#i-source"></use></svg>',
    );
  });
});
