// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { Poi } from "@/types/Poi";

vi.mock("maplibre-gl", () => import("./Map/maplibreFake"));

import { CityMap } from "./CityMap";
import { mapMarkerNames, resetMapLibreFakes } from "./Map/maplibreFake";

const church: Poi = {
  id: "church",
  name: "A Church",
  city: "rome",
  categories: ["Church"],
  coordinates: { lat: 41, lng: 12 },
};
const museum: Poi = {
  id: "museum",
  name: "A Museum",
  city: "rome",
  categories: ["Museum"],
  coordinates: { lat: 41, lng: 12.01 },
};

const server = setupServer(
  http.get("*/api/pois/rome", () => HttpResponse.json({ pois: [church, museum] })),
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

const nativeFetch = globalThis.fetch;
beforeAll(() => {
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) =>
    nativeFetch(new URL(input, "http://localhost"), init),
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
beforeEach(() => {
  window.innerWidth = 1600;
  resetMapLibreFakes();
});
afterEach(() => {
  cleanup();
  server.resetHandlers();
});
afterAll(() => {
  server.close();
  vi.unstubAllGlobals();
});

const openMap = (path: string, initialPoi?: Poi) => {
  window.history.replaceState(null, "", path);
  render(
    <CityMap
      citySlug="rome"
      cityName="Rome"
      coordinates={[12, 41]}
      initialZoom={15}
      initialPoi={initialPoi}
    />,
  );
};

it("opens the page's place at once, then adds the city's other places", async () => {
  openMap("/rome/church", church);

  expect(screen.getByRole("heading", { name: "A Church" })).toBeInTheDocument();
  expect(screen.getByText("Loading places…")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Religion 1" })).not.toBeInTheDocument();

  expect(await screen.findByRole("button", { name: "Religion 1" })).toBeVisible();
  await waitFor(() =>
    expect(mapMarkerNames()).toEqual(expect.arrayContaining(["A Church", "A Museum"])),
  );
  expect(screen.queryByText("Loading places…")).not.toBeInTheDocument();
  expect(window.location.pathname).toBe("/rome/church");
});

it("keeps the place readable when the list fails, and loads the list on Retry", async () => {
  server.use(
    http.get("*/api/pois/rome", () => HttpResponse.json({ pois: null }, { status: 503 }), {
      once: true,
    }),
  );
  openMap("/rome/church", church);

  expect(await screen.findByRole("alert")).toHaveTextContent("Places could not be loaded.");
  expect(await screen.findByText("A real story response.")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Retry" }));
  await waitFor(() => expect(mapMarkerNames()).toContain("A Museum"));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("keeps a just-published place open when the list does not have it yet", async () => {
  server.use(http.get("*/api/pois/rome", () => HttpResponse.json({ pois: [museum] })));
  openMap("/rome/church", church);

  await waitFor(() => expect(mapMarkerNames()).toContain("A Museum"));
  expect(screen.getByRole("heading", { name: "A Church" })).toBeInTheDocument();
  expect(window.location.pathname).toBe("/rome/church");
});

it("opens a place named only by the address once the list arrives", async () => {
  // Going back to the map restores the address of a place the page did not start on.
  openMap("/rome/museum");

  expect(await screen.findByRole("heading", { name: "A Museum" })).toBeInTheDocument();
  expect(window.location.pathname).toBe("/rome/museum");
});
