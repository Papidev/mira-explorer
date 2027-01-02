import { useMemo, useState } from "react";
import type { PoiCategory, PoiCategoryDefinition } from "@/types/PoiCategory";
import { categoryFilter } from "@/types/PoiCategory/filter";
import type { Poi } from "@/types/Poi";

/**
 * The visitor's Category Filter and how it treats the open POI. A POI opened from search or a
 * Story's link stays open and on the map even when the filter hides it. A hidden POI opened
 * another way, such as a shared link, resets the filter to show it. Changing the filter closes an
 * open POI it hides.
 */
export const useCategoryFilter = (
  definitions: PoiCategoryDefinition[],
  pois: Poi[],
  selectedPoiId: string | null,
  selectPoi: (poiId: string | null) => void,
) => {
  const [selection, setSelection] = useState<PoiCategory[]>([]);
  const [searchPoiId, setSearchPoiId] = useState<string | null>(null);
  const [previousSelectedPoiId, setPreviousSelectedPoiId] = useState(selectedPoiId);
  const filter = useMemo(
    () => categoryFilter(definitions, pois, selection),
    [definitions, pois, selection],
  );
  const searched = searchPoiId !== null && searchPoiId === selectedPoiId;
  const selectedPoi = selectedPoiId
    ? (searched ? pois : filter.visible).find((poi) => poi.id === selectedPoiId)
    : undefined;
  const searchExcluded = Boolean(selectedPoi && !filter.visible.includes(selectedPoi));
  if (selectedPoiId !== previousSelectedPoiId) {
    setPreviousSelectedPoiId(selectedPoiId);
    if (searchPoiId !== selectedPoiId) setSearchPoiId(null);
    if (selectedPoiId && !selectedPoi && pois.some((poi) => poi.id === selectedPoiId))
      setSelection([]);
  }
  const markers = useMemo(
    () =>
      (searchExcluded && selectedPoi ? [...filter.visible, selectedPoi] : filter.visible).map(
        (poi) => ({ poi, color: filter.markerColor(poi) }),
      ),
    [filter, searchExcluded, selectedPoi],
  );

  return {
    filter,
    selectedPoi,
    /** The open POI came from search or a Story's link and the filter hides it. */
    searchExcluded,
    markers,
    selectCategories: (next: PoiCategory[]) => {
      setSelection(next);
      if (selectedPoi && !searched && categoryFilter(definitions, pois, next).excludes(selectedPoi))
        selectPoi(null);
    },
    /** Call before opening a POI chosen in search or in a Story. */
    markSearched: setSearchPoiId,
  };
};
