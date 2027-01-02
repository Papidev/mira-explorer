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

/** A tile or chip of the category filters, whose names end with their place count. */
const filterButton = (name: string) =>
  within(screen.getByRole("region", { name: "Category filters" })).getByRole("button", {
    name: new RegExp(`^${name} \\d+$`),
  });
const queryFilterButton = (name: string) =>
  within(screen.getByRole("region", { name: "Category filters" })).queryByRole("button", {
    name: new RegExp(`^${name} \\d+$`),
  });
const pressedFilters = () =>
  within(screen.getByRole("region", { name: "Category filters" }))
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);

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
  it("starts on all places, narrows to the chosen categories, and returns when they are cleared", async () => {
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

    expect(pressedFilters()).toEqual(["All places 4"]);
    expect(mapMarkerNames()).toContain("An Unclassified Place");
    expect(queryFilterButton("Churches")).not.toBeInTheDocument();

    await user.click(filterButton("Religion"));
    expect(pressedFilters()).toEqual(["Religion 2", "All 2"]);
    expect(getListedPois()).toHaveLength(2);
    expect(mapMarkerNames()).not.toContain("A Museum");
    expect(mapMarkerNames()).not.toContain("An Unclassified Place");

    await user.click(filterButton("Arts & Culture"));
    expect(getListedPois()).toHaveLength(3);
    expect(mapMarkerNames().filter((name) => name === "A Church Museum")).toHaveLength(1);

    await user.click(filterButton("All places"));
    expect(pressedFilters()).toEqual(["All places 4"]);
    expect(getListedPois()).toHaveLength(4);

    filterButton("Religion").focus();
    await user.keyboard("{Enter}");
    expect(getListedPois()).toHaveLength(2);
    await user.keyboard("{Enter}");
    expect(pressedFilters()).toEqual(["All places 4"]);
    expect(getListedPois()).toHaveLength(4);
  });

  it("narrows a category to its subcategories and widens it again", async () => {
    const user = userEvent.setup();
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={[
          ...pois,
          { ...pois[0], id: "basilica", name: "A Basilica", categories: ["Church", "Basilica"] },
        ]}
      />,
    );

    await user.click(filterButton("Religion"));
    expect(
      within(screen.getByRole("group", { name: "Religion subcategories" }))
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual(["All 3", "Basilicas 1", "Churches 2"]);

    await user.click(filterButton("Basilicas"));
    expect(pressedFilters()).toEqual(["Religion 3", "Basilicas 1"]);
    expect(getListedPois()).toHaveLength(1);

    await user.click(filterButton("Churches"));
    expect(pressedFilters()).toEqual(["Religion 3", "Basilicas 1", "Churches 2"]);
    await user.click(filterButton("All"));
    expect(pressedFilters()).toEqual(["Religion 3", "All 3"]);

    await user.click(filterButton("Basilicas"));
    await user.click(filterButton("Basilicas"));
    expect(pressedFilters()).toEqual(["Religion 3", "All 3"]);
    expect(getListedPois()).toHaveLength(3);
  });

  it("opens and closes filters by swipe", async () => {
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
    expect(filterButton("All places")).toBeVisible();
  });

  it("keeps matching details open, closes excluded details, and restores them from history", async () => {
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
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    await user.click(filterButton("Arts & Culture"));
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    await user.click(filterButton("Religion"));
    expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
    await user.click(filterButton("Arts & Culture"));
    expect(screen.queryByRole("heading", { name: "A Museum" })).not.toBeInTheDocument();
    expect(window.location.search).toBe("?source=shared");
    expect(window.location.hash).toBe("#map");
    await user.click(
      within(screen.getByRole("complementary", { name: "Discover places" })).getByRole("button", {
        name: "A Church",
      }),
    );
    expect(screen.getByRole("heading", { name: "A Church" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/rome/church");
    expect(selectedMapMarkerName()).toBe("A Church");
    expect(await screen.findByText("A real story response.")).toBeInTheDocument();
    await user.click(filterButton("Arts & Culture"));
    await user.click(filterButton("Religion"));
    expect(mapMarkerNames()).not.toContain("A Church");
    expect(screen.queryByRole("heading", { name: "A Church" })).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/rome");
    window.history.back();
    expect(await screen.findByRole("heading", { name: "A Church" })).toBeInTheDocument();
    expect(getListedPois()).toHaveLength(4);
    window.history.forward();
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "A Church" })).not.toBeInTheDocument(),
    );
    await user.click(filterButton("Arts & Culture"));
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
  await user.click(filterButton("A lookout"));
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
  expect(pressedFilters()).toEqual(["Observation lookout 1"]);
  expect(getListedPois()).toHaveLength(1);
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
    await user.click(filterButton("Arts & Culture"));
    const search = screen.getByRole("combobox", { name: "Search" });
    await user.type(search, "A Church");
    await user.click(await screen.findByRole("option", { name: "A Church" }));
    expect(await screen.findByRole("heading", { name: "A Church" })).toBeVisible();
    expect(screen.getByText("This place is excluded by your active filters.")).toBeVisible();
    expect(pressedFilters()).toEqual(["Arts & Culture 2", "All 2"]);
    expect(getListedPois()).toHaveLength(2);
    expect(selectedMapMarkerName()).toBe("A Church");
    expect(await screen.findByText("A real story response.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(mapMarkerNames()).not.toContain("A Church");
    expect(pressedFilters()).toEqual(["Arts & Culture 2", "All 2"]);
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
        pois={[
          ...pois,
          {
            ...pois[0],
            id: "castle",
            name: "A Castle",
            categories: ["Castle"],
            coordinates: { lat: 41, lng: 12.1 },
          },
        ]}
      />,
    );
    await user.click(filterButton("Architecture"));
    const search = screen.getByRole("combobox", { name: "Search" });
    await user.type(search, "A Church");
    await user.click(await screen.findByRole("option", { name: "A Church" }));
    await user.type(search, "A Museum");
    await user.click(await screen.findByRole("option", { name: "A Museum" }));
    expect(mapMarkerNames()).not.toContain("A Church");
    expect(selectedMapMarkerName()).toBe("A Museum");
    expect(getListedPois()).toHaveLength(1);
    expect(screen.getByText("This place is excluded by your active filters.")).toBeVisible();
    clickMapMarker("A Castle");
    expect(await screen.findByRole("heading", { name: "A Castle" })).toBeVisible();
    expect(mapMarkerNames()).not.toContain("A Museum");
    expect(
      screen.queryByText("This place is excluded by your active filters."),
    ).not.toBeInTheDocument();
    expect(pressedFilters()).toEqual(["Architecture 1", "All 1"]);
  });

  it("opens a place a Story mentions, centered and selected, while the filter that hides it stays", async () => {
    const user = userEvent.setup();
    server.use(
      http.get("*/api/pois/rome/church/dialog-content", () =>
        HttpResponse.json({
          storyContent: {
            introduction: "It stands beside A Museum.",
            topics: { history: [], design: [], art: [] },
            relatedPeople: [],
          },
        }),
      ),
      http.get(
        "*/api/pois/rome/museum/dialog-content",
        () => new HttpResponse(null, { status: 404 }),
      ),
    );
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12, 41]}
        initialZoom={15}
        pois={pois}
      />,
    );
    await user.click(filterButton("Religion"));
    clickMapMarker("A Church");
    expect(mapMarkerNames()).not.toContain("A Museum");

    await user.click(await screen.findByRole("link", { name: "A Museum" }));
    expect(await screen.findByRole("heading", { level: 1, name: "A Museum" })).toBeInTheDocument();
    expect(selectedMapMarkerName()).toBe("A Museum");
    // Beside the details drawer, so slightly off the place's own longitude.
    expect((cameraUpdates.at(-1)?.center as [number, number])[0]).toBeCloseTo(12.01, 2);
    expect(window.location.pathname).toBe("/rome/museum");
    expect(pressedFilters()).toEqual(["Religion 2", "All 2"]);
    expect(mapMarkerNames()).not.toContain("An Unclassified Place");
    // Its Story was withdrawn after the map loaded: the visitor is told and can go back.
    expect(await screen.findByText("This place is unavailable.")).toBeInTheDocument();

    act(() => window.history.back());
    expect(await screen.findByRole("link", { name: "A Museum" })).toBeInTheDocument();
    expect(mapMarkerNames()).not.toContain("A Museum");
    expect(pressedFilters()).toEqual(["Religion 2", "All 2"]);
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

  describe("Person views in Web Analytics", () => {
    const openSharedPerson = async () => {
      server.use(
        http.get("*/api/people/by-slug/vespasian", () =>
          HttpResponse.json({
            person: { id: "person-id", name: "Vespasian", description: [], curiosities: [] },
          }),
        ),
      );
      window.history.replaceState(null, "", "/rome/museum?person=vespasian");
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
    };
    // The analytics script, absent here, sends what is waiting in this queue.
    const personView = ["pageview", { route: "/rome/[...slug]", path: "/people/vespasian" }];
    // Other tests open People too, and leave their views in the queue.
    beforeEach(() => {
      delete window.va;
      delete window.vaq;
    });
    afterEach(() => localStorage.removeItem("va-disable"));

    it("counts each opening as a view of the Person's page, but not going back to the place", async () => {
      await openSharedPerson();
      expect(window.vaq).toEqual([personView]);

      await userEvent.setup().click(screen.getByRole("button", { name: "Back to A Museum" }));
      expect(screen.getByRole("heading", { name: "A Museum" })).toBeInTheDocument();
      expect(window.vaq).toEqual([personView]);

      window.history.back();
      expect(await screen.findByRole("heading", { name: "Vespasian" })).toBeInTheDocument();
      expect(window.vaq).toEqual([personView, personView]);
    });

    it("counts nothing when the browser opted out", async () => {
      localStorage.setItem("va-disable", "true");
      await openSharedPerson();
      expect(window.vaq).toBeUndefined();
    });
  });

  it("replaces a place ID link with its canonical slug and preserves other URL parts", async () => {
    window.history.replaceState(null, "", "/rome/online-id?source=share#map");
    const historyLength = window.history.length;
    render(
      <CityExplorer
        citySlug="rome"
        cityName="Rome"
        coordinates={[12.5, 41.9]}
        initialZoom={15}
        pois={[{ ...pois[1], id: "online-id", slug: "colosseum" }]}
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
