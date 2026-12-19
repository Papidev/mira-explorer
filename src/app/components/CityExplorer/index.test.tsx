// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { Poi } from "@/types/Poi";

vi.mock("maplibre-gl", () => import("../Map/maplibreFake"));

import { CityExplorer } from ".";
import { setThemePreference } from "@/app/theme";
import {
  cameraUpdates,
  clickMapMarker,
  finishMapLoad,
  holdMapLoad,
  hoverMapMarker,
  mapDrawsLayer,
  mapMarkerNames,
  resetMapLibreFakes,
  selectedMapMarkerName,
  selectedMapMarkerTip,
} from "../Map/maplibreFake";

const pois: Poi[] = (
  [
    { id: "church", name: "A Church", categories: ["Church"] },
    { id: "museum", name: "A Museum", categories: ["Museum"] },
    { id: "both", name: "A Church Museum", categories: ["Church", "Museum"] },
    { id: "unknown", name: "An Unclassified Place", categories: [] },
  ] satisfies Array<Pick<Poi, "id" | "name" | "categories">>
).map((poi, index) => ({
  city: "Rome",
  // Apart, so each marker can be hovered and clicked on its own.
  coordinates: { lat: 41, lng: 12 + index * 0.01 },
  ...poi,
}));
const server = setupServer(
  http.get("*/api/pois/rome/previews", () => HttpResponse.json({ previews: {} })),
  http.get("*/api/pois/rome/:id/dialog-content", () =>
    HttpResponse.json({
      storyContent: {
        introduction: "A real story response.",
        topics: { history: [], design: [], art: [] },
        relatedPeople: [],
      },
    }),
  ),
);
describe("map start-up", () => {
  it("shows the loading status until the map is first drawn", () => {
    holdMapLoad();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading the map…");
    finishMapLoad();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("adds preview text to the hover card once the map is drawn", async () => {
    server.use(
      http.get("*/api/pois/rome/previews", () =>
        HttpResponse.json({ previews: { church: { previewDescription: "A quiet nave." } } }),
      ),
    );
    holdMapLoad();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    hoverMapMarker("A Church");
    expect(screen.getByRole("heading", { level: 3, name: "A Church" })).toBeInTheDocument();
    expect(screen.queryByText("A quiet nave.")).not.toBeInTheDocument();

    finishMapLoad();
    expect(await screen.findByText("A quiet nave.")).toBeInTheDocument();
  });

  it("skips the hover previews on touch-only phones", async () => {
    const requestedUrls: string[] = [];
    const recordRequest = ({ request }: { request: Request }) => requestedUrls.push(request.url);
    server.events.on("request:start", recordRequest);
    const matchMedia = window.matchMedia;
    window.matchMedia = (query) =>
      query === "(hover: none) and (pointer: coarse)"
        ? ({ matches: true } as MediaQueryList)
        : matchMedia(query);
    try {
      window.innerWidth = 390;
      render(
        <CityExplorer
          citySlug="rome"
          cityName="Rome"
          coordinates={[12, 41]}
          initialZoom={15}
          pois={pois}
        />,
      );
      clickMapMarker("A Church");
      expect(await screen.findByText("A real story response.")).toBeInTheDocument();
      expect(requestedUrls.some((url) => url.endsWith("/previews"))).toBe(false);
    } finally {
      window.matchMedia = matchMedia;
      server.events.removeListener("request:start", recordRequest);
    }
  });
});

const getListedPois = () =>
  within(screen.getByRole("complementary", { name: "Discover places" })).queryAllByRole("listitem");

const nativeFetch = globalThis.fetch;
beforeEach(() => {
  // A wide desktop, where the filters and an open place both fit beside the map.
  window.innerWidth = 1600;
  window.history.replaceState(null, "", "/rome");
  resetMapLibreFakes();
});
beforeAll(() => {
  vi.stubGlobal("fetch", (input: string | URL | Request, init?: RequestInit) =>
    nativeFetch(typeof input === "string" ? new URL(input, "http://localhost") : input, init),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  server.listen({ onUnhandledRequest: "error" });
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});

describe("visitor category filtering", () => {
  it("isolates a parent and its children on double-click, then restores all categories", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    expect(screen.getByText("Double-click a category to show only that one.")).toBeVisible();
    await user.dblClick(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Arts & Culture" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    await user.click(screen.getByRole("button", { name: "Show subcategories for Religion" }));
    expect(screen.getByRole("checkbox", { name: "Churches" })).toBeChecked();
    expect(getListedPois()).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "A Museum" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "A Church Museum" })).toBeVisible();

    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(getListedPois()).toHaveLength(4);
  });

  it("isolates a subcategory from mixed or empty selections and allows single-click additions", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    await user.dblClick(screen.getByRole("checkbox", { name: "Museums" }));
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Religion" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Arts & Culture" })).toBePartiallyChecked();
    expect(getListedPois()).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "A Church" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(getListedPois()).toHaveLength(3);
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(getListedPois()).toHaveLength(0);
    await user.dblClick(screen.getByRole("checkbox", { name: "Museums" }));
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(getListedPois()).toHaveLength(2);
  });

  it("isolates categories by double-clicking their names, counts, or disclosure arrows", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    await user.dblClick(screen.getByText("Religion", { exact: true }));
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Arts & Culture" })).not.toBeChecked();
    expect(getListedPois()).toHaveLength(2);

    await user.dblClick(
      screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }),
    );
    expect(screen.getByRole("checkbox", { name: "Religion" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Arts & Culture" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    await user.dblClick(screen.getByText("Museums", { exact: true }));
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Arts & Culture" })).toBePartiallyChecked();

    await user.dblClick(
      within(screen.getByRole("button", { name: "Show subcategories for Religion" })).getByText(
        "2",
      ),
    );
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Museums" })).not.toBeChecked();
  });

  it("groups architectural, public, memorial, and remaining places", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={[
          ...pois,
          ...["Castle", "Square", "Monument", "Archaeological Site"].map((category) => ({
            ...pois[0],
            id: category,
            name: `A ${category}`,
            categories: [category],
          })),
        ]}
      />,
    );

    for (const [parent, child] of [
      ["Architecture", "Castle"],
      ["Public Spaces", "Square"],
      ["Memorials", "Monument"],
      ["Other places", "Archaeological Site"],
    ]) {
      expect(screen.getByRole("checkbox", { name: parent })).toBeChecked();
      await user.click(screen.getByRole("button", { name: `Show subcategories for ${parent}` }));
      expect(screen.getByRole("checkbox", { name: child })).toBeChecked();
    }

    await user.click(screen.getByRole("checkbox", { name: "Other places" }));
    expect(screen.getByRole("checkbox", { name: "Archaeological Site" })).not.toBeChecked();
    expect(getListedPois()).toHaveLength(6);

    await user.click(screen.getByRole("checkbox", { name: "Archaeological Site" }));
    expect(screen.getByRole("checkbox", { name: "Other places" })).toBeChecked();
    expect(getListedPois()).toHaveLength(8);
  });

  it("opens subcategories from the category row while keeping checkbox selection separate", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    await user.click(screen.getByText("Religion", { exact: true }));
    expect(screen.getByRole("checkbox", { name: "Churches" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();
    expect(getListedPois()).toHaveLength(4);

    await user.click(
      within(screen.getByRole("button", { name: "Hide subcategories for Religion" })).getByText(
        "2",
      ),
    );
    expect(screen.queryByRole("checkbox", { name: "Churches" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();

    screen.getByRole("button", { name: "Show subcategories for Religion" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("checkbox", { name: "Churches" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByRole("checkbox", { name: "Churches" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Hide subcategories for Religion" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("toggles the category accordion from its title and summary without changing selection", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeVisible();
    expect(screen.queryByRole("checkbox", { name: "Churches" })).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();

    await user.click(screen.getByText("All categories", { exact: true }));
    expect(screen.getByRole("button", { name: "Show categories" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();

    await user.click(screen.getByText("All", { exact: true }));
    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await user.click(screen.getByText("All categories", { exact: true }));
    screen.getByRole("button", { name: "Show categories" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBeChecked();
    expect(getListedPois()).toHaveLength(0);
  });

  it("opens and closes filters by swipe, then matches selected categories until fully cleared", async () => {
    window.innerWidth = 390;
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    const edge = screen.getByRole("button", { name: "Open filters" });
    expect(screen.queryByRole("button", { name: /^Categories/ })).not.toBeInTheDocument();
    fireEvent.touchStart(edge, { touches: [{ clientX: 5, clientY: 100 }] });
    fireEvent.touchEnd(edge, { changedTouches: [{ clientX: 25, clientY: 100 }] });
    expect(edge).toBeInTheDocument();
    fireEvent.touchStart(edge, { touches: [{ clientX: 5, clientY: 100 }] });
    fireEvent.touchEnd(edge, { changedTouches: [{ clientX: 80, clientY: 220 }] });
    expect(edge).toBeInTheDocument();
    fireEvent.touchStart(edge, { touches: [{ clientX: 5, clientY: 100 }] });
    fireEvent.touchMove(edge, {
      touches: [
        { clientX: 35, clientY: 100 },
        { clientX: 40, clientY: 120 },
      ],
    });
    fireEvent.touchEnd(edge, { changedTouches: [{ clientX: 100, clientY: 100 }] });
    expect(edge).toBeInTheDocument();
    fireEvent.touchStart(edge, { touches: [{ clientX: 5, clientY: 100 }] });
    fireEvent.touchEnd(edge, { changedTouches: [{ clientX: 100, clientY: 105 }] });
    expect(screen.queryByRole("button", { name: "Open filters" })).not.toBeInTheDocument();
    fireEvent.touchStart(await screen.findByRole("complementary", { name: "Discover places" }), {
      touches: [{ clientX: 200, clientY: 150 }],
    });
    fireEvent.touchEnd(screen.getByRole("complementary", { name: "Discover places" }), {
      changedTouches: [{ clientX: 100, clientY: 155 }],
    });
    expect(screen.getByRole("button", { name: "Open filters" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open filters" }));
    expect(screen.queryByRole("checkbox", { name: "Museums" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    await user.click(screen.getByRole("button", { name: "Show subcategories for Religion" }));
    expect(getListedPois()).toHaveLength(4);
    expect(mapMarkerNames()).toContain("An Unclassified Place");
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    expect(getListedPois()).toHaveLength(2);
    expect(mapMarkerNames()).not.toContain("An Unclassified Place");
    expect(mapMarkerNames()).not.toContain("A Museum");
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    expect(getListedPois()).toHaveLength(4);
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();
    expect(mapMarkerNames().filter((name) => name === "A Church Museum")).toHaveLength(1);
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(getListedPois()).toHaveLength(2);
    expect(mapMarkerNames()).not.toContain("A Church");
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(getListedPois()).toHaveLength(0);
    expect(mapMarkerNames()).toEqual([]);
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "Museums" })).not.toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    expect(getListedPois()).toHaveLength(2);
    expect(mapMarkerNames()).toContain("A Museum");
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    await user.click(screen.getByRole("button", { name: "Hide categories" }));
    expect(screen.queryByRole("checkbox", { name: "Museums" })).not.toBeInTheDocument();
    expect(getListedPois()).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    screen.getByRole("checkbox", { name: "All categories" }).focus();
    await user.keyboard(" ");
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBePartiallyChecked();
    expect(getListedPois()).toHaveLength(4);
    expect(mapMarkerNames()).toContain("An Unclassified Place");
    await user.keyboard(" ");
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).not.toBeChecked();
    expect(getListedPois()).toHaveLength(0);
    await user.keyboard(" ");
    expect(getListedPois()).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBePartiallyChecked();
    expect(getListedPois()).toHaveLength(4);
  });

  it("keeps matching details open, closes excluded details, and does not reopen them after clearing", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/rome/museum?source=shared#map");
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
        initialSelectedPoiId="museum"
      />,
    );
    expect(screen.queryByRole("button", { name: "Open filters" })).not.toBeInTheDocument();
    expect(selectedMapMarkerName()).toBe("A Museum");
    await user.click(screen.getByRole("button", { name: "Close filters" }));
    expect(screen.getByRole("button", { name: "Open filters" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open filters" }));
    expect(screen.queryByRole("checkbox", { name: "Museums" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    await user.click(screen.getByRole("button", { name: "Show subcategories for Religion" }));
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    expect(screen.queryByRole("heading", { name: "A Museum" })).not.toBeInTheDocument();
    expect(window.location.search).toBe("?source=shared");
    expect(window.location.hash).toBe("#map");
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.queryByRole("heading", { name: "A Museum" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    await user.click(
      within(screen.getByRole("complementary", { name: "Discover places" })).getByRole("button", {
        name: "A Church",
      }),
    );
    expect(screen.getByRole("heading", { name: "A Church" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/rome/church");
    expect(selectedMapMarkerName()).toBe("A Church");
    expect(await screen.findByText("A real story response.")).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(getListedPois()).toHaveLength(0);
    expect(mapMarkerNames()).toEqual([]);
    expect(screen.queryByRole("heading", { name: "A Church" })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/rome");
    window.history.back();
    expect(await screen.findByRole("heading", { name: "A Church" })).toBeInTheDocument();
    expect(getListedPois()).toHaveLength(4);
    window.history.forward();
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "A Church" })).not.toBeInTheDocument(),
    );
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(screen.queryByRole("heading", { name: "A Church" })).not.toBeInTheDocument();
    await user.click(
      within(screen.getByRole("complementary", { name: "Discover places" })).getByRole("button", {
        name: "A Museum",
      }),
    );
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    const historyLength = window.history.length;
    await user.click(
      within(screen.getByRole("complementary", { name: "Discover places" })).getByRole("button", {
        name: "A Museum",
      }),
    );
    expect(window.history.length).toBe(historyLength);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(mapMarkerNames()).toContain("A Museum");
    expect(selectedMapMarkerName()).not.toBe("A Museum");
    expect(window.location.search).toBe("?source=shared");
    window.history.back();
    expect(await screen.findByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    cleanup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
        initialSelectedPoiId="museum"
      />,
    );
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    window.history.replaceState(null, "", "/rome/missing");
    fireEvent.popState(window);
    expect(screen.queryByRole("heading", { name: "A Museum" })).not.toBeInTheDocument();
  });

  it("names the tab after the open place, and after the city when none is open", async () => {
    window.history.replaceState(null, "", "/rome/museum");
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await waitFor(() => expect(document.title).toBe("A Museum · Mira"));
    await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));
    expect(document.title).toBe("Rome · Mira");
    window.history.back();
    await waitFor(() => expect(document.title).toBe("A Museum · Mira"));
  });

  it("removes a link to an unknown place from the URL and keeps the rest", async () => {
    window.history.replaceState(null, "", "/rome/does-not-exist?source=shared#map");
    const historyLength = window.history.length;
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    await waitFor(() => expect(window.location.pathname).toBe("/rome"));
    expect(window.location.search).toBe("?source=shared");
    expect(window.location.hash).toBe("#map");
    expect(window.history.length).toBe(historyLength);
    expect(screen.queryByRole("heading", { level: 1, name: /A / })).not.toBeInTheDocument();

    window.history.pushState(null, "", "/rome/gone");
    fireEvent.popState(window);
    await waitFor(() => expect(window.location.pathname).toBe("/rome"));
  });

  it("selects and clears every child with its parent, with disjoint child counts", async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, "", "/rome/basilica");
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={[
          ...pois,
          {
            id: "basilica",
            name: "A Basilica",
            city: "Rome",
            coordinates: { lat: 41, lng: 12 },
            categories: ["Church", "Basilica"],
          },
          {
            id: "cathedral",
            name: "A Cathedral",
            city: "Rome",
            coordinates: { lat: 41, lng: 12 },
            categories: ["Church", "Basilica", "Cathedral"],
          },
        ]}
        initialSelectedPoiId="basilica"
      />,
    );
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "All",
    );
    expect(getListedPois()).toHaveLength(6);
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.queryByRole("checkbox", { name: "Basilicas" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(getListedPois()).toHaveLength(4);
    expect(screen.queryByRole("checkbox", { name: "Basilicas" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show subcategories for Religion" }));
    expect(screen.getByRole("checkbox", { name: "Basilicas" })).toBeChecked();
    ["Basilicas", "Cathedrals", "Churches"].forEach((name, index) =>
      expect(screen.getAllByRole("checkbox")[index + 4]).toHaveAccessibleName(name),
    );
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByRole("checkbox", { name: "Basilicas" })).toHaveAccessibleDescription(
      "Subcategory of Religion",
    );
    expect(screen.getByRole("checkbox", { name: "Religion" }).parentElement).toHaveTextContent("4");
    expect(screen.getByRole("checkbox", { name: "Churches" }).parentElement).toHaveTextContent("2");
    expect(screen.getByRole("checkbox", { name: "Basilicas" }).parentElement).toHaveTextContent(
      "1",
    );
    expect(screen.getByRole("checkbox", { name: "Cathedrals" }).parentElement).toHaveTextContent(
      "1",
    );
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByRole("checkbox", { name: "Cathedrals" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Religion" })).not.toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "Churches" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Basilicas" })).toBeChecked();
    expect(getListedPois()).toHaveLength(4);
    expect(screen.queryByRole("heading", { name: "A Basilica" })).not.toBeInTheDocument();
    await user.click(
      within(screen.getByRole("complementary", { name: "Discover places" })).getByRole("button", {
        name: "A Basilica",
      }),
    );
    expect(screen.getByRole("heading", { name: "A Basilica" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByRole("checkbox", { name: "Cathedrals" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Religion" })).not.toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "Churches" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Basilicas" })).not.toBeChecked();
    expect(getListedPois()).toHaveLength(0);
    expect(mapMarkerNames()).toEqual([]);
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(screen.getByRole("checkbox", { name: "Religion" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Religion" })).toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "Basilicas" })).toBeChecked();
    expect(getListedPois()).toHaveLength(2);
    expect(mapMarkerNames()).not.toContain("A Church");
    expect(screen.queryByRole("heading", { name: "A Basilica" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    expect(getListedPois()).toHaveLength(4);
    await user.click(screen.getByRole("checkbox", { name: "Basilicas" }));
    expect(screen.queryByRole("heading", { name: "A Basilica" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(getListedPois()).toHaveLength(0);
    expect(screen.queryByRole("heading", { name: "A Basilica" })).not.toBeInTheDocument();
  });

  it("hides empty categories and subcategories, and collapsing preserves selection", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    expect(screen.queryByRole("checkbox", { name: "Aqueduct" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Churches" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show subcategories for Religion" }));
    expect(screen.queryByRole("checkbox", { name: "Cathedrals" })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: "Basilicas" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("checkbox", { name: "Churches" }));
    expect(getListedPois()).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide subcategories for Religion" }));
    expect(screen.queryByRole("checkbox", { name: "Churches" })).not.toBeInTheDocument();
    expect(getListedPois()).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Show subcategories for Religion" }));
    expect(screen.getByRole("checkbox", { name: "Churches" })).toBeChecked();
  });
});

it("shows newly created categories and preserves filter membership when a category is renamed", async () => {
  const { DEFAULT_POI_CATEGORY_DEFINITIONS } = await import("@/types/PoiCategory");
  const user = userEvent.setup();
  const catalog = [
    ...pois,
    { ...pois[0], id: "lookout", name: "A Lookout", categories: ["Lookout"] },
  ];
  const definitions = [
    ...DEFAULT_POI_CATEGORY_DEFINITIONS,
    { id: "Lookout", name: "Lookout", label: "A lookout" },
  ];
  const view = render(
    <CityExplorer
      citySlug="rome"
      cityName="Rome"
      coordinates={[12, 41]}
      initialZoom={15}
      pois={catalog}
      categoryDefinitions={definitions}
    />,
  );
  expect(screen.getByRole("checkbox", { name: "A lookout" })).toBeVisible();
  ["All categories", "A lookout", "Arts & Culture", "Religion"].forEach((name, index) =>
    expect(screen.getAllByRole("checkbox")[index]).toHaveAccessibleName(name),
  );
  expect(screen.getByRole("checkbox", { name: "A lookout" })).toBeChecked();
  await user.click(screen.getByRole("checkbox", { name: "All categories" }));
  await user.click(screen.getByRole("checkbox", { name: "A lookout" }));
  expect(getListedPois()).toHaveLength(1);
  expect(mapMarkerNames()).toContain("A Lookout");
  view.rerender(
    <CityExplorer
      citySlug="rome"
      cityName="Rome"
      coordinates={[12, 41]}
      initialZoom={15}
      pois={catalog}
      categoryDefinitions={[
        ...DEFAULT_POI_CATEGORY_DEFINITIONS,
        { id: "Lookout", name: "Observation lookout" },
      ]}
    />,
  );
  expect(screen.getByRole("checkbox", { name: "Observation lookout" })).toBeChecked();
  expect(screen.queryByRole("checkbox", { name: "Lookout" })).not.toBeInTheDocument();
  expect(getListedPois()).toHaveLength(1);
});

// The unused child must not prevent the parent from becoming fully selected.
const treeDefinitions = [
  { id: "Culture", name: "Cultural places" },
  { id: "Museum", name: "Museum", label: "Museums", parent: "Culture" },
  { id: "Church", name: "Church", parent: "Culture" },
  { id: "Abbey", name: "Abbey", parent: "Culture" },
  { id: "Monument", name: "Monument" },
];
const treePois: Poi[] = [
  ...pois,
  // Apart from the others, so no marker hides in a count bubble.
  {
    ...pois[0],
    id: "culture",
    name: "A Cultural Place",
    categories: ["Culture"],
    coordinates: { lat: 41, lng: 12.1 },
  },
  {
    ...pois[0],
    id: "monument",
    name: "A Monument",
    categories: ["Monument"],
    coordinates: { lat: 41, lng: 12.11 },
  },
];

describe("category filter tree", () => {
  it("shows the selected leaf count while collapsed without counting parents or unavailable children", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={treePois}
        categoryDefinitions={treeDefinitions}
      />,
    );
    expect(screen.getByText("All", { exact: true })).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.getByText("None", { exact: true })).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: "Cultural places" }));
    expect(screen.getByText("2 selected", { exact: true })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Hide categories" }));
    expect(screen.queryByRole("checkbox", { name: "Cultural places" })).not.toBeInTheDocument();
    expect(screen.getByText("2 selected", { exact: true })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "2 selected",
    );
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.getByText("All", { exact: true })).toBeVisible();
    expect(screen.getByRole("button", { name: "Show categories" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("opens collapsed categories when clearing All by keyboard but keeps them closed when selecting All", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={treePois}
        categoryDefinitions={treeDefinitions}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Hide categories" }));
    screen.getByRole("checkbox", { name: "All categories" }).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Monument" })).toBeVisible();
    expect(getListedPois()).toHaveLength(0);
    await user.click(screen.getByRole("button", { name: "Hide categories" }));
    screen.getByRole("checkbox", { name: "All categories" }).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Show categories" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("checkbox", { name: "Cultural places" })).not.toBeInTheDocument();
    expect(getListedPois()).toHaveLength(6);
  });

  it("restores checked parent and All states after reselecting the missing child", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={treePois}
        categoryDefinitions={treeDefinitions}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Show subcategories for Cultural places" }),
    );
    expect(screen.queryByRole("checkbox", { name: "Abbey" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "2 selected",
    );
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    expect(mapMarkerNames()).not.toContain("A Cultural Place");
    await user.click(
      screen.getByRole("button", { name: "Hide subcategories for Cultural places" }),
    );
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBePartiallyChecked();
    await user.click(screen.getByRole("button", { name: "Hide categories" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    await user.click(screen.getByRole("button", { name: "Show categories" }));
    expect(screen.queryByRole("checkbox", { name: "Museums" })).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Show subcategories for Cultural places" }),
    );
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).toBeChecked();
      expect(checkbox).not.toBePartiallyChecked();
    }
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "All",
    );
    expect(getListedPois()).toHaveLength(6);
    expect(mapMarkerNames()).toContain("An Unclassified Place");
  });

  it("selects all children from a mixed parent and clears them from a checked parent", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={treePois}
        categoryDefinitions={treeDefinitions}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "All",
    );
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "None",
    );
    await user.click(
      screen.getByRole("button", { name: "Show subcategories for Cultural places" }),
    );
    await user.click(screen.getByRole("checkbox", { name: "Church" }));
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBePartiallyChecked();
    expect(getListedPois()).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "1 selected",
    );
    await user.click(screen.getByRole("checkbox", { name: "Cultural places" }));
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).not.toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "Church" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "2 selected",
    );
    expect(screen.getByRole("checkbox", { name: "Monument" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    expect(getListedPois()).toHaveLength(4);
    expect(mapMarkerNames()).toContain("A Cultural Place");
    expect(
      within(screen.getByRole("complementary", { name: "Discover places" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(4);
    await user.click(screen.getByRole("checkbox", { name: "Cultural places" }));
    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).not.toBeChecked();
      expect(checkbox).not.toBePartiallyChecked();
    }
    expect(getListedPois()).toHaveLength(0);
    expect(mapMarkerNames()).toEqual([]);
  });

  it("completes a parent from individual children without selecting another group", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={treePois}
        categoryDefinitions={treeDefinitions}
      />,
    );
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "All",
    );
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    expect(screen.getByRole("button", { name: "Hide categories" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "None",
    );
    await user.click(
      screen.getByRole("button", { name: "Show subcategories for Cultural places" }),
    );
    await user.click(screen.getByRole("checkbox", { name: "Church" }));
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Cultural places" })).not.toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "2 selected",
    );
    expect(screen.getByRole("checkbox", { name: "Monument" })).not.toBeChecked();
    expect(getListedPois()).toHaveLength(4);
    await user.click(screen.getByRole("checkbox", { name: "Monument" }));
    expect(screen.getByRole("checkbox", { name: "All categories" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBePartiallyChecked();
    expect(screen.getByRole("checkbox", { name: "All categories" })).toHaveAccessibleDescription(
      "All",
    );
    expect(getListedPois()).toHaveLength(6);
  });
});

it("centers the selected marker in the visible map from both the map and the list", async () => {
  const user = userEvent.setup();
  render(
    <CityExplorer
      citySlug="rome"
      cityName="Rome"
      coordinates={[12.44, 41.9]}
      initialZoom={15}
      pois={[
        { ...pois[0], coordinates: { lng: 12.45, lat: 41.9 } },
        { ...pois[1], coordinates: { lng: 12.5, lat: 41.89 } },
      ]}
    />,
  );
  clickMapMarker("A Church");
  // The place lands in the middle of the map left visible beside the 96 px panel.
  expect(selectedMapMarkerTip()).toEqual({ x: -48, y: 0 });
  expect(cameraUpdates.at(-1)).toMatchObject({ duration: 600 });
  expect(selectedMapMarkerName()).toBe("A Church");

  cameraUpdates.length = 0;
  await user.click(screen.getByRole("button", { name: "A Museum" }));
  expect(cameraUpdates).toHaveLength(1);
  expect(selectedMapMarkerTip()).toEqual({ x: -48, y: 0 });
  expect(cameraUpdates[0].duration).toBeGreaterThan(600);
  expect(selectedMapMarkerName()).toBe("A Museum");
  expect(mapMarkerNames()).toContain("A Church");
  expect(await screen.findByRole("heading", { name: "A Museum" })).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Close filters" }));
  expect(cameraUpdates).toHaveLength(1);
  clickMapMarker("A Museum");
  expect(selectedMapMarkerTip()).toEqual({ x: -224, y: 0 });
});

it("keeps at least 40% of the screen for the map when a place opens", async () => {
  const user = userEvent.setup();
  window.innerWidth = 1280;
  render(
    <CityExplorer
      citySlug="rome"
      cityName="Rome"
      coordinates={[12.44, 41.9]}
      initialZoom={15}
      pois={[{ ...pois[0], coordinates: { lng: 12.45, lat: 41.9 } }]}
    />,
  );
  expect(screen.queryByRole("button", { name: "Open filters" })).not.toBeInTheDocument();

  // Filters and the place would leave the map 480 of 1280 px, so the filters step aside.
  clickMapMarker("A Church");
  expect(await screen.findByRole("heading", { name: "A Church" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Open filters" })).toBeInTheDocument();
  expect(selectedMapMarkerTip()).toEqual({ x: -224, y: 0 });

  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(screen.queryByRole("button", { name: "Open filters" })).not.toBeInTheDocument();
});

it("keeps the filters beside an open place while the map still has 40% of the width", () => {
  window.innerWidth = 1280;
  render(
    <CityExplorer
      citySlug="rome"
      cityName="Rome"
      coordinates={[12.44, 41.9]}
      initialZoom={15}
      pois={[{ ...pois[0], coordinates: { lng: 12.45, lat: 41.9 } }]}
    />,
  );
  clickMapMarker("A Church");
  expect(screen.getByRole("button", { name: "Open filters" })).toBeInTheDocument();

  // At 1440 px the map keeps 640 px (44%) beside both panels, so the filters return.
  act(() => {
    window.innerWidth = 1440;
    window.dispatchEvent(new Event("resize"));
  });
  expect(screen.queryByRole("button", { name: "Open filters" })).not.toBeInTheDocument();
});

it("caps the place panel at 45% of the width on a landscape phone", () => {
  window.innerWidth = 812;
  render(
    <CityExplorer
      citySlug="rome"
      cityName="Rome"
      coordinates={[12.44, 41.9]}
      initialZoom={15}
      pois={[{ ...pois[0], coordinates: { lng: 12.45, lat: 41.9 } }]}
    />,
  );
  clickMapMarker("A Church");
  // The 365 px panel (45% of 812) leaves the map 447 px instead of 364.
  expect(selectedMapMarkerTip()).toEqual({ x: -182.5, y: 0 });
});

describe("visitor place search", () => {
  it("matches names regardless of case or accents, updates suggestions and supports keyboard selection", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={[
          ...pois,
          {
            ...pois[0],
            id: "cafe",
            name: "Café Museum",
            address: "Via Ostiense",
            coordinates: { lng: 12.5, lat: 41.8 },
          },
          { ...pois[0], id: "cafe-two", name: "Café Museum", address: "Trastevere" },
        ]}
      />,
    );
    const search = screen.getByRole("combobox", { name: "Search" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    await user.type(search, "CAFE");
    expect(await screen.findByRole("option", { name: /Café Museum.*Via Ostiense/ })).toBeVisible();
    expect(screen.getByRole("option", { name: /Café Museum.*Trastevere/ })).toBeVisible();
    expect(screen.getAllByRole("option")).toHaveLength(2);
    await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    expect(await screen.findByRole("heading", { name: "Café Museum" })).toBeVisible();
    expect(selectedMapMarkerName()).toBe("Café Museum");
    expect(selectedMapMarkerTip()).toEqual({ x: -48, y: 0 });
    expect(window.location.pathname).toBe("/rome/cafe");
    expect(search).toHaveValue("");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    // Searching for the same place again must focus it even if its coordinates have not changed.
    const historyLength = window.history.length;
    cameraUpdates.length = 0;
    await user.type(search, "cafe");
    await user.click(await screen.findByRole("option", { name: /Café Museum.*Via Ostiense/ }));
    expect(cameraUpdates).toHaveLength(1);
    expect(window.history.length).toBe(historyLength);
  });

  it("shows no matches without searching outside the supplied public catalog and dismisses with Escape", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    const search = screen.getByRole("combobox", { name: "Search" });
    await user.type(search, "unpublished place");
    expect(await screen.findByText("No places match your search.")).toBeVisible();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
    await user.clear(search);
    await user.type(search, "museum");
    expect(await screen.findAllByRole("option")).toHaveLength(2);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(search).toHaveValue("");
    expect(window.location.pathname).toBe("/rome");
  });

  it("finds a place from its words in any order, with a small typo", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await user.type(screen.getByRole("combobox", { name: "Search" }), "musem church");
    expect(await screen.findByRole("option", { name: "A Church Museum" })).toBeVisible();
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });

  it("opens an excluded search result without changing the filtered list, then removes its marker on close", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    await user.click(screen.getByRole("checkbox", { name: "Museums" }));
    const search = screen.getByRole("combobox", { name: "Search" });
    await user.type(search, "A Church");
    await user.click(await screen.findByRole("option", { name: "A Church" }));
    expect(await screen.findByRole("heading", { name: "A Church" })).toBeVisible();
    expect(screen.getByText("This place is excluded by your active filters.")).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Religion" })).not.toBeChecked();
    expect(getListedPois()).toHaveLength(2);
    expect(selectedMapMarkerName()).toBe("A Church");
    expect(await screen.findByText("A real story response.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(mapMarkerNames()).not.toContain("A Church");
    expect(screen.getByRole("checkbox", { name: "Museums" })).toBeChecked();
    expect(getListedPois()).toHaveLength(2);
  });

  it("replaces the previous search exception and keeps ordinary marker selections subject to filters", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await user.click(screen.getByRole("checkbox", { name: "All categories" }));
    await user.click(screen.getByRole("button", { name: "Show subcategories for Arts & Culture" }));
    const search = screen.getByRole("combobox", { name: "Search" });
    await user.type(search, "A Church");
    await user.click(await screen.findByRole("option", { name: "A Church" }));
    await user.type(search, "A Museum");
    await user.click(await screen.findByRole("option", { name: "A Museum" }));
    expect(mapMarkerNames()).not.toContain("A Church");
    expect(selectedMapMarkerName()).toBe("A Museum");
    expect(getListedPois()).toHaveLength(0);
    expect(screen.getByRole("checkbox", { name: "All categories" })).not.toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Religion" }));
    expect(screen.getByText("This place is excluded by your active filters.")).toBeVisible();
    clickMapMarker("A Church");
    expect(await screen.findByRole("heading", { name: "A Church" })).toBeVisible();
    expect(mapMarkerNames()).not.toContain("A Museum");
    expect(
      screen.queryByText("This place is excluded by your active filters."),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Museums" })).not.toBeChecked();
  });

  it("closes tablet discovery after selecting a suggestion and focuses the place", async () => {
    window.innerWidth = 800;
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Open filters" }));
    await user.type(screen.getByRole("combobox", { name: "Search" }), "museum");
    await user.click(await screen.findByRole("option", { name: "A Museum" }));
    expect(await screen.findByRole("heading", { name: "A Museum" })).toBeVisible();
    expect(screen.queryByRole("combobox", { name: "Search" })).not.toBeInTheDocument();
    // The place lands in the middle of the map left beside the 360 px panel.
    expect(selectedMapMarkerTip()).toEqual({ x: -180, y: 0 });
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("button", { name: "Open filters" })).toBeVisible();
  });
  it("opens a stable POI slug, retains its context for People, and follows browser history", async () => {
    const user = userEvent.setup();
    const place = {
      ...pois[0],
      id: "8aa5be62-82a6-4776-a2cd-bc5b1be60996",
      slug: "colosseum",
      name: "Renamed Colosseum",
    };
    server.use(
      http.get("*/api/pois/rome/:id/dialog-content", () =>
        HttpResponse.json({
          storyContent: {
            introduction: "A shared Story.",
            topics: { history: [], design: [], art: [] },
            relatedPeople: [
              { personId: "internal-person-id", name: "Vespasian", slug: "vespasian" },
            ],
          },
        }),
      ),
      http.get("*/api/people/by-slug/vespasian", ({ request }) => {
        expect(new URL(request.url).searchParams.get("poiId")).toBe(place.id);
        return HttpResponse.json({
          person: {
            id: "internal-person-id",
            name: "Vespasian",
            description: ["A shared biography.", "More context."],
            curiosities: [],
          },
        });
      }),
    );
    window.history.replaceState(null, "", "/rome/colosseum?source=share#map");
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12.5, 41.9]}
        initialZoom={15}
        pois={[place]}
      />,
    );
    expect(await screen.findByText("A shared Story.")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Vespasian" }));
    expect(await screen.findByText("A shared biography.")).toBeInTheDocument();
    expect(new URLSearchParams(window.location.search).get("person")).toBe("vespasian");
    expect(window.location.pathname).toBe("/rome/colosseum");
    window.history.back();
    expect(await screen.findByRole("heading", { name: "Renamed Colosseum" })).toBeInTheDocument();
    window.history.forward();
    expect(await screen.findByRole("heading", { name: "Vespasian" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to Renamed Colosseum" }));
    expect(screen.getByRole("heading", { name: "Renamed Colosseum" })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe("/rome/colosseum?source=share");
    expect(window.location.hash).toBe("#map");
    await user.click(screen.getByRole("link", { name: "Vespasian" }));
    expect(await screen.findByRole("heading", { name: "Vespasian" })).toBeInTheDocument();
    clickMapMarker("Renamed Colosseum");
    expect(screen.getByRole("heading", { name: "Renamed Colosseum" })).toBeInTheDocument();
  });

  it("opens the online place when a local copy shares its slug, from the link and either marker", async () => {
    const online = { ...pois[0], id: "online-id", slug: "shared", name: "Online Place" };
    const localCopy = { ...pois[1], id: "shared", name: "Local Copy" };
    window.history.replaceState(null, "", "/rome/shared");
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12.5, 41.9]}
        initialZoom={15}
        pois={[online, localCopy]}
      />,
    );
    expect(await screen.findByRole("heading", { name: "Online Place" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/rome/shared");
    clickMapMarker("Local Copy");
    expect(await screen.findByRole("heading", { name: "Online Place" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/rome/shared");
  });

  it.each(["?person=vespasian", "/museum?person=vespasian"])(
    "opens a shared Person URL %s",
    async (query) => {
      server.use(
        http.get("*/api/people/by-slug/vespasian", () =>
          HttpResponse.json({
            person: {
              id: "another-id",
              name: "Vespasian",
              description: ["Shared profile.", "Context."],
              curiosities: [],
            },
          }),
        ),
      );
      window.history.replaceState(null, "", `/rome${query}`);
      render(
        <CityExplorer
          citySlug="rome"
          cityName="Rome"
          coordinates={[12.5, 41.9]}
          initialZoom={15}
          pois={pois}
        />,
      );
      expect(await screen.findByRole("heading", { name: "Vespasian" })).toBeInTheDocument();
      expect(screen.getByText("Shared profile.")).toBeInTheDocument();
      if (query.startsWith("/museum"))
        expect(screen.getByRole("button", { name: "Back to A Museum" })).toBeInTheDocument();
      else expect(screen.queryByRole("button", { name: /^Back to/ })).not.toBeInTheDocument();
      await userEvent.setup().click(screen.getByRole("button", { name: "Close" }));
      expect(window.location.pathname + window.location.search).toBe(
        query.startsWith("/museum") ? "/rome/museum" : "/rome",
      );
      if (query.startsWith("/museum"))
        expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    },
  );

  it("replaces a renamed place link with its canonical slug and preserves other URL parts", async () => {
    window.history.replaceState(null, "", "/rome/old-local-id?source=share#map");
    const historyLength = window.history.length;
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12.5, 41.9]}
        initialZoom={15}
        pois={[{ ...pois[1], id: "online-id", slug: "colosseum" }]}
        aliases={{ "old-local-id": "online-id" }}
      />,
    );
    expect(await screen.findByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    expect(window.location.pathname + window.location.search).toBe("/rome/colosseum?source=share");
    expect(window.location.hash).toBe("#map");
    expect(window.history.length).toBe(historyLength);
  });
});

describe("phone place search", () => {
  it("searches from a bar over the map instead of the filters panel", async () => {
    window.innerWidth = 390;
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );

    const search = screen.getByRole("combobox", { name: "Search" });
    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    expect(
      screen.getByRole("complementary", { name: "Discover places", hidden: true }),
    ).not.toContainElement(search);

    await user.type(search, "museum");
    await user.click(await screen.findByRole("option", { name: "A Museum" }));
    expect(await screen.findByRole("heading", { name: "A Museum" })).toBeVisible();
    expect(window.location.pathname).toBe("/rome/museum");
  });

  it("lists places only while the filters panel is open or closing", async () => {
    window.innerWidth = 390;
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    const poiRow = () => screen.queryByRole("button", { name: "A Museum", hidden: true });

    expect(poiRow()).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Open filters" }));
    expect(poiRow()).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Close filters" }));
    await waitFor(() => expect(poiRow()).not.toBeInTheDocument());
  });
});

describe("transport on the map", () => {
  it("lets visitors hide a group of stops, and keeps it hidden after a theme switch", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    expect(mapDrawsLayer("poi_surface")).toBe(true);

    await user.click(screen.getByRole("button", { name: "Transport on the map" }));
    await user.click(screen.getByRole("checkbox", { name: "Buses & trams" }));

    expect(screen.getByRole("checkbox", { name: "Buses & trams" })).not.toBeChecked();
    expect(mapDrawsLayer("poi_surface")).toBe(false);
    expect(mapDrawsLayer("poi_metro")).toBe(true);

    act(() => setThemePreference("dark"));
    expect(mapDrawsLayer("poi_surface")).toBe(false);
    expect(mapDrawsLayer("poi_metro")).toBe(true);

    delete document.documentElement.dataset.theme;
  });
});
