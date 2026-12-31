import { describe, expect, it } from "vitest";
import { createPublicCatalog } from "@/server/publicCatalog";
import { createExampleContent } from "./createExampleContent";

const image = {
  thumbnailUrl: "https://example.com/image.jpg",
  originalImageUrl: "https://example.com/image.jpg",
  commonsPageUrl: "https://commons.wikimedia.org/wiki/File:Image.jpg",
  attribution: "A photographer",
  license: "CC0",
};
const person = (id: string, year?: number) => ({
  id,
  name: id,
  description: ["Biography.", "Context."] as [string, string],
  curiosities: [],
  ...(year ? { birthDate: { year, precision: "exact" as const } } : {}),
});
const content = createExampleContent(
  createPublicCatalog(() => ({
    version: 1,
    city: "rome",
    categoryDefinitions: [{ id: "Arch", name: "Arch" }],
    pois: [
      {
        poi: {
          id: "colosseum",
          name: "Colosseum",
          // Versioned places can carry a display name instead of the catalog's city ID.
          city: "Roma",
          coordinates: { lat: 41.89, lng: 12.49 },
          mainImageUrl: image.thumbnailUrl,
        },
        storyContent: {
          introduction: "An example Story",
          topics: { history: [], design: [], art: [] },
          relatedPeople: [
            { personId: "titus", name: "Titus" },
            { personId: "vespasian", name: "Vespasian" },
            { name: "Someone without a profile" },
          ],
        },
        mainImage: image,
      },
    ],
    people: [person("titus", 39), person("vespasian", 9), person("unrelated")],
  })),
);

describe("example content", () => {
  it("shows the example places, marked as such, without totals", async () => {
    const map = await content.map("rome");
    expect(map.pois).toMatchObject([{ id: "colosseum", slug: "colosseum" }]);
    expect(map.findLinkedPoi("colosseum")?.id).toBe("colosseum");
    expect(map.publishedCounts).toEqual({ places: 0, people: 0 });
    expect(map.isExample).toBe(true);
    expect((await content.map("paris")).pois).toEqual([]);
  });

  it("opens a Story with its image and its People from oldest to newest", async () => {
    expect(await content.story("rome", "colosseum")).toMatchObject({
      status: "found",
      story: {
        detail: null,
        mainImageUrl: image.thumbnailUrl,
        storyContent: {
          introduction: "An example Story",
          relatedPeople: [
            { name: "Someone without a profile" },
            { personId: "vespasian", slug: "vespasian" },
            { personId: "titus", slug: "titus" },
          ],
        },
      },
    });
    expect(await content.story("rome", "missing")).toEqual({ status: "not-found" });
  });

  it("opens only the People of an example Story", async () => {
    const context = { city: "rome", poiId: "colosseum" };
    expect(await content.person({ id: "vespasian" }, context)).toMatchObject({
      status: "found",
      person: { id: "vespasian", slug: "vespasian" },
      detail: null,
    });
    expect((await content.person({ slug: "vespasian" })).status).toBe("found");
    expect((await content.person({ slug: "vespasian" }, { city: "paris" })).status).toBe(
      "not-found",
    );
    expect((await content.person({ id: "unrelated" }, context)).status).toBe("not-found");
    expect(await content.personPage("vespasian")).toMatchObject({
      status: "found",
      places: [{ city: "rome", pois: [{ id: "colosseum" }] }],
    });
    expect(await content.personPage("unrelated")).toEqual({ status: "not-found" });
    expect(await content.peopleSlugs()).toEqual(["titus", "vespasian"]);
  });
});
