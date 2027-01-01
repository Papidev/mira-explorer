import { describe, expect, it } from "vitest";
import type { Poi } from "@/types/Poi";
import { DEFAULT_POI_CATEGORY_DEFINITIONS as definitions, matchesPoiCategory } from ".";
import { categoryFilter, OTHER_ARCHAEOLOGICAL_SITES } from "./filter";

const poi = (id: string, categories: string[]): Poi => ({
  id,
  name: id,
  categories,
  city: "Rome",
  coordinates: { lat: 41.9, lng: 12.48 },
});
const pois = [
  poi("church", ["Church"]),
  poi("cathedral", ["Cathedral", "Church"]),
  poi("museum", ["Museum"]),
  poi("church-museum", ["Church", "Museum"]),
  poi("castle-museum", ["Castle", "Museum"]),
  poi("unclassified", []),
];
const ids = (shown: Poi[]) => shown.map(({ id }) => id);
const filterOf = (selection: string[]) => categoryFilter(definitions, pois, selection);

describe("matchesPoiCategory", () => {
  it.each([
    ["a category itself", ["Church"], "Church", true],
    ["a child under its parent", ["Museum"], "Arts & Culture", true],
    ["an unrelated category", ["Museum"], "Church", false],
    ["a superseded category", ["Cathedral", "Church"], "Church", false],
    ["the superseding category", ["Cathedral", "Church"], "Cathedral", true],
    ["no categories", [], "Other places", false],
  ])("matches %s: %j against %s → %s", (_, categories, selected, expected) => {
    expect(matchesPoiCategory(categories, selected, definitions)).toBe(expected);
  });
});

describe("categoryFilter", () => {
  const labels = (filter: ReturnType<typeof filterOf>, parent?: string) =>
    filter.optionsUnder(parent).map(({ label }) => label);

  it("starts on all places, uncategorized ones included, with no category on", () => {
    const filter = filterOf([]);
    expect(filter.isAll).toBe(true);
    expect(ids(filter.visible)).toEqual(ids(pois));
    expect(filter.optionsUnder().some(({ on }) => on)).toBe(false);
  });

  it("offers only categories with POIs, A to Z with the catch-all last", () => {
    const filter = categoryFilter(definitions, [...pois, poi("guild", ["Guild"])], []);
    expect(labels(filter)).toEqual(["Architecture", "Arts & Culture", "Religion", "Other places"]);
    expect(labels(filter, "Churches & cathedrals")).toEqual(["Cathedrals", "Churches"]);
  });

  it("shows a chosen group whole, and all places again once it is cleared", () => {
    const chosen = filterOf(filterOf([]).toggle("Arts & Culture"));
    expect(chosen.isWhole("Arts & Culture")).toBe(true);
    expect(chosen.optionsUnder("Arts & Culture")).toMatchObject([{ label: "Museums", on: false }]);
    expect(ids(chosen.visible)).toEqual(["museum", "church-museum", "castle-museum"]);
    expect(filterOf(chosen.toggle("Arts & Culture")).isAll).toBe(true);
  });

  it("narrows a group to its chosen subcategories, until the last one is cleared", () => {
    const narrowed = filterOf(filterOf(["Churches & cathedrals", "Castle"]).toggle("Cathedral"));
    expect(narrowed.isWhole("Churches & cathedrals")).toBe(false);
    expect(ids(narrowed.visible)).toEqual(["cathedral", "castle-museum"]);

    const widened = filterOf(narrowed.toggle("Cathedral"));
    expect(widened.isWhole("Churches & cathedrals")).toBe(true);
    expect(ids(widened.visible)).toEqual(["church", "cathedral", "church-museum", "castle-museum"]);
  });

  it("shows a narrowed group whole without touching the others", () => {
    expect(
      filterOf(["Church", "Cathedral", "Castle"]).showWhole("Churches & cathedrals").sort(),
    ).toEqual(["Castle", "Churches & cathedrals"]);
  });

  it("clears a narrowed group together with its subcategories", () => {
    expect(filterOf(["Church", "Castle"]).toggle("Churches & cathedrals")).toEqual(["Castle"]);
  });

  it("never shows uncategorized POIs in a subset", () => {
    expect(filterOf(["Cathedral", "Castle"]).excludes(pois[5])).toBe(true);
  });

  it("shows all places when no chosen category has POIs any more", () => {
    expect(filterOf(["Abbey"]).isAll).toBe(true);
  });

  it("keeps religious child scopes disjoint", () => {
    expect(ids(filterOf(["Church"]).visible)).toEqual(["church", "church-museum"]);
    expect(filterOf([]).optionsUnder("Churches & cathedrals")).toMatchObject([
      { id: "Cathedral", count: 1 },
      { id: "Church", count: 2 },
    ]);
  });

  it("keeps ungrouped archaeological sites under Other", () => {
    const sites = [
      poi("colosseum", ["Archaeological Site", "Amphitheatre"]),
      poi("baths", ["Archaeological Site", "Baths"]),
      poi("house", ["Archaeological Site", "Houses"]),
    ];
    const sitesFilter = (selection: string[]) =>
      categoryFilter(
        [
          ...definitions,
          { id: "Baths", name: "Baths", parent: "Archaeological Site" },
          { id: "Houses", name: "Houses", parent: "Archaeological Site" },
        ],
        sites,
        selection,
      );
    expect(
      sitesFilter([])
        .optionsUnder("Archaeological Site")
        .map(({ label }) => label),
    ).toEqual(["Baths", "Houses", "Other"]);
    expect(ids(sitesFilter([OTHER_ARCHAEOLOGICAL_SITES]).visible)).toEqual(["colosseum"]);
  });

  it("has no Other while Archaeological Site has no subcategories", () => {
    expect(filterOf([]).definitions).toEqual(definitions);
  });

  it("gives archaeological sites their own color, after the more specific groups", () => {
    const { markerColor } = filterOf([]);
    expect(markerColor(poi("catacombs", ["Archaeological Site"]))).toBe("#92400e");
    expect(markerColor(poi("road", ["Archaeological Site", "Guild"]))).toBe("#92400e");
    expect(markerColor(poi("tomb", ["Archaeological Site", "Mausoleum"]))).toBe("#8b5cf6");
  });

  it("colors a marker by its first matching group, preferring a selected group", () => {
    const castleMuseum = pois[4];
    expect(filterOf([]).markerColor(castleMuseum)).toBe("#10b981");
    expect(filterOf(["Castle"]).markerColor(castleMuseum)).toBe("#ea580c");
    expect(filterOf([]).markerColor(pois[5])).toBe("#3FB1CE");
  });
});
