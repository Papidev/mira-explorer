import type { Poi } from "@/types/Poi";

const slugOf = (poi: Pick<Poi, "id" | "slug">) => poi.slug ?? poi.id;

/** A POI's canonical path in its city: `/<city>/<slug>`, or its ID until it has a slug. */
export const poiPath = (city: string, poi: Pick<Poi, "id" | "slug">) =>
  `/${city}/${encodeURIComponent(slugOf(poi))}`;

/** A Person's page, outside any city: a Person can be connected to places in several. */
export const personPath = (slug: string) => `/people/${encodeURIComponent(slug)}`;

/** The POI a shared link names: by slug, then by ID. */
export const findLinkedPoi = (pois: Poi[], link: string | null | undefined) =>
  link
    ? (pois.find((poi) => slugOf(poi) === link) ?? pois.find((poi) => poi.id === link))
    : undefined;
