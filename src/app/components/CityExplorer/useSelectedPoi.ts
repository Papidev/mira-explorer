import { useEffect, useSyncExternalStore } from "react";
import type { Poi } from "@/types/Poi";
import { findLinkedPoi, poiPath } from "@/utils/poiLink";

const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  window.addEventListener("poi-selection-change", onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener("poi-selection-change", onChange);
  };
};

const updateUrl = (url: URL, replace = false) => {
  if (url.href === window.location.href) return;
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  window.dispatchEvent(new Event("poi-selection-change"));
};

const decode = (segment: string) => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/** True while the details panel shows a place or Person; `serverOpen` is the server's answer. */
export const useDetailsOpen = (citySlug: string, serverOpen: boolean) =>
  useSyncExternalStore(
    subscribe,
    () =>
      window.location.pathname.startsWith(`/${citySlug}/`) ||
      new URLSearchParams(window.location.search).has("person"),
    () => serverOpen,
  );

/** The selected place lives in the path (`/<city>/<slug>`), the selected Person in `?person=`. */
export const useSelectedPoi = (
  citySlug: string,
  initialSelectedPoiId: string | null,
  pois: Poi[],
  initialPersonSlug: string | null = null,
  poisReady = true,
) => {
  const cityPath = `/${citySlug}`;
  const location = useSyncExternalStore(
    subscribe,
    () => window.location.pathname + window.location.search,
    () => {
      const poi = pois.find(({ id }) => id === initialSelectedPoiId);
      const search = initialPersonSlug
        ? `?${new URLSearchParams({ person: initialPersonSlug })}`
        : "";
      return (poi ? poiPath(citySlug, poi) : cityPath) + search;
    },
  );
  const url = new URL(location, "http://localhost");
  const slug = url.pathname.startsWith(`${cityPath}/`)
    ? decode(url.pathname.slice(cityPath.length + 1)) || null
    : null;
  const selectedPoiId = slug === null ? null : (findLinkedPoi(pois, slug)?.id ?? null);

  useEffect(() => {
    // Until every place is known, the link may name one that is still loading.
    if (!poisReady) return;
    const poi = pois.find(({ id }) => id === selectedPoiId);
    // Renamed places get their canonical path; a place that isn't on the map just opens the map.
    const url = new URL(window.location.href);
    url.pathname = poi ? poiPath(citySlug, poi) : cityPath;
    updateUrl(url, true);
  }, [selectedPoiId, pois, poisReady, citySlug, cityPath]);

  return {
    selectedPoiId,
    selectedPersonSlug: url.searchParams.get("person"),
    selectPoi: (poiId: string | null) => {
      const url = new URL(window.location.href);
      url.searchParams.delete("person");
      const poi = pois.find(({ id }) => id === poiId);
      url.pathname = poi ? poiPath(citySlug, poi) : cityPath;
      updateUrl(url);
    },
    selectPerson: (slug: string | null) => {
      const url = new URL(window.location.href);
      if (slug) url.searchParams.set("person", slug);
      else url.searchParams.delete("person");
      updateUrl(url);
    },
  };
};
