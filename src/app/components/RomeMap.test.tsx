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
import { GET } from "@/app/api/pois/[city]/route";
import { RomeMap } from "./RomeMap";

describe("Rome map arrival", () => {
  it("opens at the Campidoglio without selecting the first published POI", async () => {
    const map = await RomeMap();
    expect(map.props.children[1].props).toMatchObject({
      coordinates: [12.4823, 41.8933],
      initialZoom: 15,
      initialPoi: undefined,
    });
  });

  it.each([{ initialPoiSlug: "peripheral-place" }, { initialPoiSlug: "missing-place" }])(
    "resolves an explicit POI link or falls back to the city centre: %o",
    async (query) => {
      const map = await RomeMap(query);
      expect(map.props.children[1].props).toMatchObject(
        query.initialPoiSlug === "missing-place"
          ? { coordinates: [12.4823, 41.8933], initialPoi: undefined }
          : { coordinates: [12.6, 41.8], initialPoi: { id: "peripheral-place" } },
      );
    },
  );

  it("shows the totals", async () => {
    const map = await RomeMap();
    render(map.props.children[0]);

    expect(screen.getByText("place").parentElement?.textContent?.trim()).toBe("1 place");
    expect(screen.getByText("people").parentElement?.textContent?.trim()).toBe("2 people");
    expect(screen.queryByText("Example places")).toBeNull();
  });

  it("lists the city's POIs without their previews", async () => {
    const response = await GET(new Request("http://localhost/api/pois/rome"), {
      params: Promise.resolve({ city: "rome" }),
    });
    const { pois } = await response.json();

    expect(pois).toMatchObject([{ id: "peripheral-place", coordinates: { lng: 12.6, lat: 41.8 } }]);
    // Previews load after the map, so they stay out of the list.
    expect(pois[0]).not.toHaveProperty("previewDescription");
  });
});
