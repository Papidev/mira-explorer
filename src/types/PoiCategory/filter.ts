import type { Poi } from "@/types/Poi";
import { categoryMarkerColors, markerStyleFor } from "@/app/components/categoryMarkerColors";
import { matchesPoiCategory, type PoiCategory, type PoiCategoryDefinition } from ".";

/** Filter-only subcategory for the archaeological sites that belong to no other subcategory. */
export const OTHER_ARCHAEOLOGICAL_SITES = "other-archaeological-sites";
const CATCH_ALLS: PoiCategory[] = ["Other places", OTHER_ARCHAEOLOGICAL_SITES];

/**
 * The Category Filter: what a selection shows, and the selection each control leads to.
 *
 * An empty selection is "All places". Otherwise a group shows whole when its own id is selected,
 * or narrowed to the subcategories whose ids are; never both.
 */
export const categoryFilter = (
  catalogDefinitions: PoiCategoryDefinition[],
  pois: Poi[],
  selection: PoiCategory[],
) => {
  const siteSubcategories = catalogDefinitions.filter(
    ({ parent }) => parent === "Archaeological Site",
  );
  const definitions = siteSubcategories.length
    ? [
        ...catalogDefinitions,
        { id: OTHER_ARCHAEOLOGICAL_SITES, name: "Other", parent: "Archaeological Site" },
      ]
    : catalogDefinitions;
  const matches = (poi: Poi, id: PoiCategory) =>
    id === OTHER_ARCHAEOLOGICAL_SITES
      ? matchesPoiCategory(poi.categories, "Archaeological Site", definitions) &&
        !siteSubcategories.some((subcategory) => poi.categories?.includes(subcategory.id))
      : matchesPoiCategory(poi.categories, id, definitions);
  const counts = new Map(
    definitions.map(({ id }) => [id, pois.filter((poi) => matches(poi, id)).length]),
  );
  const selected = selection.filter((id) => counts.get(id));
  const isAll = !selected.length;
  const childrenOf = (id: PoiCategory) =>
    definitions.filter(({ parent }) => parent === id).map((child) => child.id);
  const parentOf = (id: PoiCategory) =>
    definitions.find((definition) => definition.id === id)?.parent;
  const isOn = (id: PoiCategory) =>
    selected.includes(id) || childrenOf(id).some((child) => selected.includes(child));
  // Only "All places" also shows uncategorized POIs.
  const shows = (poi: Poi) => isAll || selected.some((id) => matches(poi, id));

  return {
    /** The catalog's categories plus the filter-only one. */
    definitions,
    isAll,
    visible: pois.filter(shows),
    /** Whether this selection hides the POI, such as the one whose details are open. */
    excludes: (poi: Poi) => !shows(poi),
    /** The groups, or a group's subcategories, that have POIs: A to Z with the catch-all last. */
    optionsUnder: (parent?: PoiCategory) =>
      definitions
        .filter((definition) => definition.parent === parent && counts.get(definition.id))
        .map(({ id, label, name }) => ({
          id,
          label: label ?? name,
          count: counts.get(id)!,
          on: isOn(id),
        }))
        .sort(
          (a, b) =>
            Number(CATCH_ALLS.includes(a.id)) - Number(CATCH_ALLS.includes(b.id)) ||
            a.label.localeCompare(b.label, "en"),
        ),
    /** Whether the group shows all its POIs, rather than some subcategories. */
    isWhole: (group: PoiCategory) => selected.includes(group),
    /** Choosing a subcategory narrows its group; clearing the last one shows the group whole. */
    toggle: (id: PoiCategory): PoiCategory[] => {
      const parent = parentOf(id);
      if (!isOn(id)) return [...selected.filter((other) => other !== parent), id];
      const next = selected.filter((other) => other !== id && !childrenOf(id).includes(other));
      return parent && !childrenOf(parent).some((child) => next.includes(child))
        ? [...next, parent]
        : next;
    },
    /** Drops the group's chosen subcategories, leaving the other groups as they are. */
    showWhole: (group: PoiCategory): PoiCategory[] => [
      ...selected.filter((id) => id !== group && !childrenOf(group).includes(id)),
      group,
    ],
    /** The first matching group in marker-color order, preferring a selected group. */
    markerColor: (poi: Poi) => {
      const matching = categoryMarkerColors.filter(({ category }) =>
        matchesPoiCategory(poi.categories, category, definitions),
      );
      const activeGroup = matching.find(({ category }) =>
        selected.some((id) => (id === category || parentOf(id) === category) && matches(poi, id)),
      );
      return (activeGroup ?? matching[0] ?? markerStyleFor(undefined)).marker;
    },
  };
};

export type CategoryFilter = ReturnType<typeof categoryFilter>;
