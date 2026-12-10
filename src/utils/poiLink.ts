import type { Poi } from "@/types/Poi";

const slugOf = (poi: Pick<Poi, "id" | "slug">) => poi.slug ?? poi.id;

/** A POI's canonical path in its city: `/<city>/<slug>`, or its ID until it has a slug. */
export const poiPath = (city: string, poi: Pick<Poi, "id" | "slug">) =>
  `/${city}/${encodeURIComponent(slugOf(poi))}`;

/** A Person's page, outside any city: a Person can be connected to places in several. */
export const personPath = (slug: string) => `/people/${encodeURIComponent(slug)}`;

/**
 * The POI a shared link names: by slug, then by ID, where `aliases` maps local IDs replaced online.
 * When POIs share a slug the first wins: online publications come first on the map.
 */
export const findLinkedPoi = (
  pois: Poi[],
  aliases: Record<string, string>,
  link: string | null | undefined,
) =>
  link
    ? (pois.find((poi) => slugOf(poi) === link) ??
      pois.find((poi) => poi.id === (aliases[link] ?? link)))
    : undefined;
