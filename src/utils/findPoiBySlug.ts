import type { Poi } from "@/types/Poi";

/**
 * The POI a shared slug opens. When POIs share a slug the first wins: online publications come
 * first on the map, so they win over local copies. A slug that matches nothing may be a local ID
 * replaced online.
 */
export const findPoiBySlug = (pois: Poi[], aliases: Record<string, string>, slug: string) =>
  pois.find((poi) => (poi.slug ?? poi.id) === slug) ??
  (aliases[slug] ? pois.find((poi) => poi.id === aliases[slug]) : undefined);
