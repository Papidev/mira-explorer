"use client";

import { useEffect, useState, type ComponentProps } from "react";
import type { Poi } from "@/types/Poi";
import { CityExplorer } from "@/app/components/CityExplorer";

type Props = Omit<
  ComponentProps<typeof CityExplorer>,
  "pois" | "poisStatus" | "onRetryPois" | "initialSelectedPoiId"
> & {
  /** The POI the page opens on: readable before, and without, the rest of the list. */
  initialPoi?: Poi;
};

/** Opens the map on the page's own POI and loads the city's other POIs separately. */
export const CityMap = ({ initialPoi, ...props }: Props) => {
  const { citySlug } = props;
  const [loadedPois, setLoadedPois] = useState<Poi[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/pois/${citySlug}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Places are unavailable.");
        return response.json();
      })
      .then(({ pois }: { pois: Poi[] }) => setLoadedPois(pois))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [citySlug, attempt]);

  // The CDN's list can be slightly older than the page, so a just-published place stays open.
  const pois =
    initialPoi && !loadedPois?.some(({ id }) => id === initialPoi.id)
      ? [...(loadedPois ?? []), initialPoi]
      : (loadedPois ?? []);

  return (
    <CityExplorer
      {...props}
      initialSelectedPoiId={initialPoi?.id ?? null}
      pois={pois}
      poisStatus={loadedPois ? "ready" : failed ? "failed" : "loading"}
      onRetryPois={() => {
        setFailed(false);
        setAttempt((current) => current + 1);
      }}
    />
  );
};
