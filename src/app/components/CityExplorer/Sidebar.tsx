import { useId } from "react";
import type { Poi } from "@/types/Poi";
import {
  DEFAULT_POI_CATEGORY_DEFINITIONS,
  type PoiCategory,
  type PoiCategoryDefinition,
} from "@/types/PoiCategory";
import type { CategoryFilter } from "@/types/PoiCategory/filter";
import { DrawerCloseButton } from "@/app/components/ui/DrawerCloseButton";
import { CategoryFilters } from "./CategoryFilters";
import { PoiRow } from "./PoiRow";
import { Search } from "./Search";
import type { PoisStatus } from ".";

export const Sidebar = ({
  categoryDefinitions = DEFAULT_POI_CATEGORY_DEFINITIONS,
  pois,
  poisStatus,
  visiblePois,
  filter,
  selectedPoiId,
  onSelectCategories,
  onOpenPoi,
  onSearchPoi,
  onClose,
}: {
  categoryDefinitions?: PoiCategoryDefinition[];
  pois: Poi[];
  poisStatus: PoisStatus;
  visiblePois: Poi[];
  filter: CategoryFilter;
  selectedPoiId: string | null;
  onSelectCategories: (categories: PoiCategory[]) => void;
  onOpenPoi: (poiId: string) => void;
  /** Omitted when search sits over the map instead. */
  onSearchPoi?: (poi: Poi) => void;
  onClose: () => void;
}) => {
  const poisHeadingId = useId();
  return (
    <aside
      aria-label="Discover places"
      className="border-line bg-canvas text-ink flex h-full w-full shrink-0 flex-col overflow-hidden border-r"
    >
      <div className="border-line shrink-0 border-b px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-2xl/7 tracking-tight">Explore the city</h2>
          <DrawerCloseButton label="Close filters" onClick={onClose} transparent />
        </div>
        <p className="text-ink-muted text-xs/5">
          Every place of interest in Rome and its surroundings, hidden corners included. Filter to
          what interests you.
        </p>
        <span aria-hidden="true" className="bg-brand mt-3 block h-1 w-10 rounded-full" />
      </div>
      {onSearchPoi && (
        <div className="shrink-0 px-4 pt-3 pb-2">
          <Search pois={pois} poisStatus={poisStatus} onSelect={onSearchPoi} />
        </div>
      )}
      {poisStatus !== "ready" && (
        <p role="status" className="text-ink-muted px-5 pt-2 text-sm">
          {poisStatus === "loading" ? "Loading places…" : "Places could not be loaded."}
        </p>
      )}
      {/* Categories and their counts need every place, not just the open one. */}
      <div
        hidden={poisStatus !== "ready"}
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-4"
      >
        <CategoryFilters filter={filter} total={pois.length} onSelect={onSelectCategories} />
        <h3 id={poisHeadingId} className="text-ink-muted mt-5 px-1 text-sm font-semibold">
          Places matching your filters
        </h3>
        {!pois.length && <p className="text-ink-subtle mt-2 text-sm">No places to explore yet.</p>}
        <ul
          aria-labelledby={poisHeadingId}
          className="mt-3 space-y-2"
          onClick={(event) => {
            const poiId = (event.target as Element)
              .closest<HTMLElement>("[data-poi-id]")
              ?.getAttribute("data-poi-id");
            if (poiId) onOpenPoi(poiId);
          }}
        >
          {visiblePois.map((poi) => (
            <PoiRow
              key={poi.id}
              poi={poi}
              selected={selectedPoiId === poi.id}
              categoryDefinitions={categoryDefinitions}
            />
          ))}
        </ul>
      </div>
    </aside>
  );
};
