import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function readGlobalStyles() {
  return readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
}

function getCssBlock(css: string, selector: string) {
  const match = css.match(new RegExp(`${selector} \\{([\\s\\S]*?)\\n\\}`));

  return match?.[1] ?? "";
}

describe("archive app card layout styles", () => {
  it("keeps thumbnail media at a stable widescreen ratio instead of a narrow strip", () => {
    const mediaInnerStyles = getCssBlock(
      readGlobalStyles(),
      "\\.app-card-media-inner"
    );

    expect(mediaInnerStyles).toContain("aspect-ratio: 16 / 9");
    expect(mediaInnerStyles).toContain("width: min(100%, 560px)");
    expect(mediaInnerStyles).not.toContain("max-height");
  });

  it("clips thumbnail media so wide filtered cards cannot cover card titles", () => {
    const mediaStyles = getCssBlock(readGlobalStyles(), "\\.app-card-media");

    expect(mediaStyles).toContain("overflow: hidden");
  });

  it("keeps repeated cards compact and defers offscreen rendering", () => {
    const cardStyles = getCssBlock(readGlobalStyles(), "\\.app-card");

    expect(cardStyles).toContain("border-radius: 8px");
    expect(cardStyles).toContain("content-visibility: auto");
    expect(cardStyles).toContain("contain-intrinsic-size: 440px");
  });

  it("keeps the hero unframed and representative tags on one mobile row", () => {
    const styles = readGlobalStyles();
    const heroStyles = getCssBlock(styles, "\\.archive-hero");
    const mobileTagStyles = styles.match(
      /\.archive-hero \.tag-filter-bar \{([\s\S]*?)\n\}/
    )?.[1] ?? "";
    const mobileTagChipStyles = styles.match(
      /\.archive-hero \.tag-filter-bar \.tag-chip \{([\s\S]*?)\n  \}/
    )?.[1] ?? "";

    expect(heroStyles).toContain("border: 0");
    expect(heroStyles).toContain("background: transparent");
    expect(heroStyles).toContain("backdrop-filter: none");
    expect(heroStyles).toContain("box-shadow: none");
    expect(mobileTagStyles).toContain("flex-wrap: nowrap");
    expect(mobileTagStyles).toContain("overflow-x: auto");
    expect(mobileTagChipStyles).toContain("flex: 0 0 auto");
    expect(mobileTagChipStyles).toContain("min-width: max-content");
    expect(mobileTagChipStyles).toContain("white-space: nowrap");
  });

  it("lays out app cards up to four per row responsively on wide screens", () => {
    const styles = readGlobalStyles();
    const gridStyles = getCssBlock(styles, "\\.app-grid");
    const wideGridStyles =
      styles.match(
        /@media \(min-width: 1440px\) \{\n  \.app-grid \{([\s\S]*?)\n  \}/
      )?.[1] ?? "";

    expect(gridStyles).toContain(
      "grid-template-columns: repeat(auto-fit, minmax(210px, 1fr))"
    );
    expect(wideGridStyles).toContain(
      "grid-template-columns: repeat(4, minmax(0, 1fr))"
    );
  });

  it("scales the full-body hero mascot without cropping it", () => {
    const styles = readGlobalStyles();
    const heroTopStyles = getCssBlock(styles, "\\.archive-hero-top");
    const mascotStyles = getCssBlock(styles, "\\.archive-hero-mascot-image");

    expect(heroTopStyles).toContain(
      "--hero-mascot-width: clamp(72px, 8vw, 112px)"
    );
    expect(heroTopStyles).toContain(
      "grid-template-columns: minmax(0, 1fr) var(--hero-mascot-width)"
    );
    expect(heroTopStyles).toContain("gap: clamp(14px, 2vw, 24px)");
    expect(mascotStyles).toContain("width: var(--hero-mascot-width)");
    expect(mascotStyles).toContain("height: auto");
    expect(mascotStyles).toContain("object-fit: contain");
    expect(mascotStyles).not.toContain("object-fit: cover");
  });
});
