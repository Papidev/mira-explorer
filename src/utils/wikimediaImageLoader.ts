"use client";

import type { ImageLoaderProps } from "next/image";

// Wikimedia serves thumbnails only at these widths; any other width returns 400.
const WIKIMEDIA_WIDTHS = [20, 40, 60, 120, 250, 330, 500, 960];

// Wikimedia resizes its own thumbnails, so they skip Vercel Image Optimization and its quota.
// Other images (unscaled Wikimedia originals) are served as they are.
const wikimediaImageLoader = ({ src, width }: ImageLoaderProps) => {
  // The width may follow a page prefix, as in ".../lossy-page1-960px-File.tif.jpg".
  const match = src.match(
    /^(https:\/\/thumb\.wikimedia\.org\/.+\/(?:[a-z]+-)*(?:page\d+-)?)(\d+)px-(.+)$/,
  );
  if (!match) return src;
  const [, base, storedWidth, rest] = match;
  // The stored width is the largest we know the original supports.
  const candidates = WIKIMEDIA_WIDTHS.filter((w) => w <= Number(storedWidth));
  return `${base}${candidates.find((w) => w >= width) ?? candidates.at(-1) ?? storedWidth}px-${rest}`;
};

export default wikimediaImageLoader;
