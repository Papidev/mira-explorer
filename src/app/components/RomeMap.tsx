import { connection } from "next/server";
import { preload } from "react-dom";
import { visitorContent } from "@/server/visitorContent";
import { CityMap } from "@/app/components/CityMap";
import { RomeHeader } from "@/app/rome/RomeHeader";

type Props = {
  initialPoiSlug?: string;
  initialPersonSlug?: string;
};

export const RomeMap = async ({ initialPoiSlug, initialPersonSlug }: Props = {}) => {
  await connection();
  const map = await visitorContent.map("rome");
  if (map.status !== "found")
    return (
      <>
        <RomeHeader />
        <p role="status" className="text-ink-muted p-6">
          Places are temporarily unavailable. Please try again later.
        </p>
      </>
    );
  const { pois, categoryDefinitions, publishedCounts } = map;
  const initialSelectedPoi = map.findLinkedPoi(initialPoiSlug);
  const coordinates: [number, number] = initialSelectedPoi
    ? [initialSelectedPoi.coordinates.lng, initialSelectedPoi.coordinates.lat]
    : [12.4823, 41.8933]; // Piazza del Campidoglio: default arrival in Rome's historic centre.
  // A shared place's Story is in the page's HTML; on failure the panel loads it as usual.
  const initialStory = initialSelectedPoi
    ? await visitorContent
        .story("rome", initialSelectedPoi.id)
        .then((result) =>
          result.status === "found" ? { ...result.story, poiId: initialSelectedPoi.id } : null,
        )
    : null;

  // The list starts downloading with the page instead of waiting for its scripts.
  preload("/api/pois/rome", { as: "fetch", crossOrigin: "anonymous" });

  return (
    <>
      <RomeHeader
        // Without online publications, such as in a clone, the totals would read zero.
        counts={publishedCounts.places ? publishedCounts : undefined}
        isExample={map.isExample}
        detailsOpen={Boolean(initialSelectedPoi ?? initialPersonSlug)}
      />
      {pois.length ? (
        <CityMap
          citySlug="rome"
          cityName="Rome"
          categoryDefinitions={categoryDefinitions}
          coordinates={coordinates}
          initialZoom={15}
          initialPoi={initialSelectedPoi}
          initialPersonSlug={initialPersonSlug}
          initialStory={initialStory}
        />
      ) : (
        <p role="status" className="text-ink-muted p-6">
          No published places are available yet.
        </p>
      )}
    </>
  );
};
