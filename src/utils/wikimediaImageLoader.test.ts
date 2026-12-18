import { describe, expect, it } from "vitest";
import wikimediaImageLoader from "./wikimediaImageLoader";

const thumb = (width: number, prefix = "") =>
  `https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Piazza_Navona.jpg/${prefix}${width}px-Piazza_Navona.jpg?utm_source=commons.wikimedia.org`;

describe("Wikimedia image loader", () => {
  it("asks Wikimedia for the smallest supported thumbnail that covers the width", () => {
    expect(wikimediaImageLoader({ src: thumb(960), width: 384 })).toBe(thumb(500));
    expect(wikimediaImageLoader({ src: thumb(960), width: 250 })).toBe(thumb(250));
    expect(wikimediaImageLoader({ src: thumb(960), width: 16 })).toBe(thumb(20));
  });

  it("never goes beyond the stored thumbnail width", () => {
    expect(wikimediaImageLoader({ src: thumb(960), width: 3840 })).toBe(thumb(960));
    expect(wikimediaImageLoader({ src: thumb(500, "page1-"), width: 960 })).toBe(
      thumb(500, "page1-"),
    );
  });

  it("keeps the page prefix of multi-page files", () => {
    expect(wikimediaImageLoader({ src: thumb(960, "lossy-page1-"), width: 300 })).toBe(
      thumb(330, "lossy-page1-"),
    );
  });

  it("serves unscaled originals as they are", () => {
    const original =
      "https://upload.wikimedia.org/wikipedia/commons/8/86/Pope.jpg?utm_content=thumbnail_unscaled";
    expect(wikimediaImageLoader({ src: original, width: 640 })).toBe(original);
  });
});
