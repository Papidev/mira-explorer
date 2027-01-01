import { describe, expect, it } from "vitest";
import type { PublishedCityPreview } from "@mira/shared";
import { exampleStoryWrite } from "@/server/content/__fixtures__/writes";
import { createVisitorContent } from "./createVisitorContent";

const emptyCity: PublishedCityPreview = { city: "rome", pois: [], categoryDefinitions: [] };
// Online reads default to an empty city with nothing published.
const contentOf = (online: Partial<Parameters<typeof createVisitorContent>[0]>) =>
  createVisitorContent({
    getCity: async () => emptyCity,
    getPeople: async () => [],
    getStory: async () => null,
    getPerson: async () => null,
    getPersonBySlug: async () => null,
    ...online,
  });

const online: PublishedCityPreview = {
  city: "rome",
  categoryDefinitions: [{ id: "architecture", name: "Online architecture" }],
  peopleCount: 3,
  pois: [
    {
      id: "8aa5be62-82a6-4776-a2cd-bc5b1be60996",
      slug: "colosseum",
      wikidataId: "Q10285",
      city: "rome",
      name: "Online Colosseum",
      categoryIds: ["architecture"],
      coordinates: { lat: 41.89, lng: 12.49 },
      introduction: "An online introduction.",
      mainImage: null,
    },
  ],
};

const mapOf = async (city: PublishedCityPreview) => {
  const map = await contentOf({ getCity: async () => city }).map("rome");
  if (map.status !== "found") throw new Error("Expected a map.");
  return map;
};

describe("Visitor Content map", () => {
  it("shows the published places, categories and totals", async () => {
    const map = await mapOf(online);
    expect(map.pois).toHaveLength(1);
    expect(map.pois[0]).toMatchObject({
      name: "Online Colosseum",
      categories: ["architecture"],
      previewDescription: "An online introduction.",
    });
    expect(map.categoryDefinitions).toEqual(online.categoryDefinitions);
    expect(map.publishedCounts).toEqual({ places: 1, people: 3 });
  });

  it("prepares the places once until the content changes", async () => {
    let city = online;
    const visitorContent = contentOf({ getCity: async () => city });
    const first = await visitorContent.map("rome");
    expect(await visitorContent.map("rome")).toBe(first);

    city = { ...online, pois: [{ ...online.pois[0], name: "Renamed Colosseum" }] };
    expect(await visitorContent.map("rome")).toMatchObject({
      pois: [{ name: "Renamed Colosseum" }],
    });
  });

  it("is unavailable when the online read fails", async () => {
    const visitorContent = contentOf({
      getCity: async () => {
        throw new Error("Database unavailable");
      },
    });
    expect(await visitorContent.map("rome")).toEqual({ status: "unavailable" });
  });

  it("keeps online main images with their credits", async () => {
    const mainImage = {
      id: "image",
      commonsPageUrl: "https://commons.wikimedia.org/wiki/File:Colosseum.jpg",
      thumbnailUrl: "https://upload.wikimedia.org/colosseum.jpg",
      originalImageUrl: "https://upload.wikimedia.org/colosseum-original.jpg",
      license: "CC BY-SA 4.0",
      attribution: "A photographer",
    };
    const map = await mapOf({ ...online, pois: [{ ...online.pois[0], mainImage }] });
    expect(map.mainImages).toEqual({ [online.pois[0].id]: mainImage });
  });

  it.each([
    ["colosseum", online.pois[0].id],
    [online.pois[0].id, online.pois[0].id],
    ["missing", undefined],
    [undefined, undefined],
  ])("finds the POI a link points to: %o", async (link, id) => {
    expect((await mapOf(online)).findLinkedPoi(link)?.id).toBe(id);
  });
});

describe("Visitor Content Stories and People", () => {
  const write = exampleStoryWrite();
  const visitorContent = contentOf({
    getStory: async (id) => (id === write.detail.id ? write.detail : null),
    getPerson: async (id) => (id === "vespasian" ? write.people[0].person : null),
  });

  it("returns online Markdown, image metadata and Source citations", async () => {
    expect(await visitorContent.story("rome", write.detail.id)).toMatchObject({
      status: "found",
      story: {
        storyContent: { introduction: "A Roman amphitheatre.", textFormat: "markdown" },
        detail: {
          publicationId: write.detail.publicationId,
          gallery: [],
          mainImageId: null,
          sources: write.detail.sources,
        },
      },
    });
  });

  it("orders People by birth year only, preserving same-year order and unknown dates first", async () => {
    const dates = [
      { id: "modern", birthDate: { year: 1600, month: 2, day: 2, precision: "exact" as const } },
      { id: "unknown" },
      { id: "ancient", birthDate: { year: -100, precision: "approximate" as const } },
      {
        id: "earlier-day",
        birthDate: { year: 1600, month: 2, day: 1, precision: "exact" as const },
      },
      { id: "also-unknown" },
      {
        id: "earlier-month",
        birthDate: { year: 1600, month: 1, precision: "approximate" as const },
      },
      {
        id: "same-date",
        birthDate: { year: 1600, month: 2, day: 2, precision: "approximate" as const },
      },
    ];
    const detail = structuredClone(write.detail);
    detail.story.relatedPeople = dates.map(({ id }) => ({
      personId: id,
      name: id,
      sourceIds: ["wikipedia"],
    }));
    const original = structuredClone(detail);
    const result = await contentOf({
      getStory: async () => detail,
      getPerson: async (id) => ({
        ...write.people[0].person,
        id,
        content: {
          ...write.people[0].person.content,
          birthDate: dates.find((person) => person.id === id)?.birthDate,
        },
      }),
    }).story("rome", detail.id);
    if (result.status !== "found") throw new Error("Expected a Story.");
    expect(result.story.storyContent.relatedPeople.map(({ personId }) => personId)).toEqual([
      "unknown",
      "also-unknown",
      "ancient",
      "modern",
      "earlier-day",
      "earlier-month",
      "same-date",
    ]);
    expect(detail).toEqual(original);
  });

  it("does not fall back to a legacy slug, missing publication or another city's Story", async () => {
    for (const [city, id] of [
      ["rome", "colosseum"],
      ["rome", "00000000-0000-4000-8000-000000000001"],
      ["paris", write.detail.id],
    ])
      expect(await visitorContent.story(city, id)).toEqual({ status: "not-found" });
  });

  it("returns saved People and hides missing/unlinked People", async () => {
    expect(await visitorContent.person({ id: "vespasian" })).toMatchObject({
      status: "found",
      person: { id: "vespasian", textFormat: "markdown" },
      detail: { linkedPois: [{ id: write.detail.id }] },
    });
    expect(await visitorContent.person({ id: "legacy-only-person" })).toEqual({
      status: "not-found",
    });
  });

  it("is unavailable on storage failure, without connection details or stale content", async () => {
    const fail = async () => {
      throw new Error("database credential");
    };
    const unavailable = contentOf({ getStory: fail, getPerson: fail });
    expect(await unavailable.story("rome", write.detail.id)).toEqual({ status: "unavailable" });
    expect(await unavailable.person({ id: "vespasian" })).toEqual({ status: "unavailable" });
  });

  it("finds a Person slug only within the city and the parent Story's Related People", async () => {
    const person = { ...write.people[0].person, id: "internal-id", slug: "vespasian" };
    const detail = structuredClone(write.detail);
    detail.story.relatedPeople[0].personId = person.id;
    const bySlug = contentOf({
      getStory: async () => detail,
      getPerson: async () => person,
      getPersonBySlug: async (slug) => (slug === "vespasian" ? person : null),
    });
    expect(await bySlug.person({ slug: "vespasian" }, { city: "rome" })).toMatchObject({
      status: "found",
      person: { id: "internal-id", slug: "vespasian" },
    });
    expect(
      (await bySlug.person({ slug: "vespasian" }, { city: "rome", poiId: detail.id })).status,
    ).toBe("found");
    expect((await bySlug.person({ slug: "vespasian" }, { city: "paris" })).status).toBe(
      "not-found",
    );
    expect((await bySlug.person({ slug: "missing" }, { city: "rome" })).status).toBe("not-found");
    detail.story.relatedPeople = [];
    expect(
      (await bySlug.person({ slug: "vespasian" }, { city: "rome", poiId: detail.id })).status,
    ).toBe("not-found");
  });

  it("gives a Person a page with their published places, and lists every Person", async () => {
    const person = { ...write.people[0].person, slug: "vespasian" };
    const content = contentOf({
      getCity: async () => ({ ...online, pois: [{ ...online.pois[0], id: write.detail.id }] }),
      getPeople: async () => [{ slug: "vespasian", wikidataId: "Q1419" }],
      getPersonBySlug: async (slug) => (slug === "vespasian" ? person : null),
    });
    expect(await content.personPage("vespasian")).toMatchObject({
      status: "found",
      wikidataId: "Q1419",
      places: [{ city: "rome", pois: [{ id: write.detail.id }] }],
    });
    expect(await content.personPage("missing")).toEqual({ status: "not-found" });
    expect(await content.peopleSlugs()).toEqual(["vespasian"]);
  });
});
