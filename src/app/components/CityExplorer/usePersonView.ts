import { useEffect } from "react";
import { pageview } from "@vercel/analytics";
import { personPath } from "@/utils/poiLink";

/**
 * Counts a Person opened on the map as a view of their own page, whichever city it was opened in.
 * The map keeps the Person in `?person=`, which Web Analytics ignores.
 */
export const usePersonView = (citySlug: string, personSlug: string | null) =>
  useEffect(() => {
    // Checked here too: on a direct link this view can be queued before the opt-out in WebAnalytics.
    if (!personSlug || localStorage.getItem("va-disable")) return;
    // For the same reason, the queue that <Analytics> creates may not exist yet.
    window.va ??= (...event) => {
      (window.vaq ??= []).push(event);
    };
    // The route tells these views apart from visits to the Person's public page.
    pageview({ route: `/${citySlug}/[...slug]`, path: personPath(personSlug) });
  }, [citySlug, personSlug]);
