// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("maplibre-gl", () => ({ setWorkerUrl: () => {} }));
vi.mock("next/server", () => ({ connection: async () => {} }));
// The real content rules run over a faked online read.
vi.mock("@/server/visitorContent", async () => {
  const { createVisitorContent } = await import("@/server/visitorContent/createVisitorContent");
  const online = {
    getCity: async () => ({
      city: "rome",
      categoryDefinitions: [],
      peopleCount: 2,
      pois: [
        {
          id: "peripheral-place",
          slug: "peripheral-place",
          city: "rome",
          name: "Peripheral place",
          coordinates: { lng: 12.6, lat: 41.8 },
          categoryIds: [],
          introduction: "A published place outside the historic centre.",
          mainImage: null,
        },
      ],
    }),
  };
  return {
    visitorContent: createVisitorContent({
      ...online,
      getPeople: async () => [],
      getStory: async () => null,
      getPerson: async () => null,
      getPersonBySlug: async () => null,
    }),
  };
});
import { RomeMap } from "./RomeMap";

describe("Rome map arrival", () => {
  it("opens at the Campidoglio without selecting the first published POI", async () => {
    const map = await RomeMap();
    expect(map.props.children[1].props).toMatchObject({
      coordinates: [12.4823, 41.8933],
      initialZoom: 15,
      initialSelectedPoiId: null,
    });
  });

  it.each([{ initialPoiSlug: "peripheral-place" }, { initialPoiSlug: "missing-place" }])(
    "resolves an explicit POI link or falls back to the city centre: %o",
    async (query) => {
      const map = await RomeMap(query);
      expect(map.props.children[1].props).toMatchObject(
        query.initialPoiSlug === "missing-place"
          ? { coordinates: [12.4823, 41.8933], initialSelectedPoiId: null }
          : { coordinates: [12.6, 41.8], initialSelectedPoiId: "peripheral-place" },
      );
    },
  );

  it("shows the totals and leaves previews out of the page", async () => {
    const map = await RomeMap();
    render(map.props.children[0]);

    expect(screen.getByText("place").parentElement?.textContent?.trim()).toBe("1 place");
    expect(screen.getByText("people").parentElement?.textContent?.trim()).toBe("2 people");
    expect(screen.queryByText("Example places")).toBeNull();
    expect(map.props.children[1].props.pois).toHaveLength(1);
    // Previews load after the map, so they stay out of the page's HTML.
    for (const poi of map.props.children[1].props.pois) {
      expect(poi).not.toHaveProperty("previewDescription");
      expect(poi).not.toHaveProperty("mainImageUrl");
    }
  });
});
