import { describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
// The real merge runs over a faked online read and the mocked local catalog.
vi.mock("@/server/visitorContent", async () => {
  const { createVisitorContent } = await import("@/server/visitorContent/createVisitorContent");
  const { publicCatalog } = await import("@/server/publicCatalog");
  const online = {
    getCity: async () => ({
      city: "rome",
      categoryDefinitions: [],
      pois: [
        {
          id: "0b6f3c1e-8c1a-4a55-9a51-1c2f8f7c9d10",
          slug: "ara-pacis",
          city: "rome",
          name: "Ara Pacis",
          coordinates: { lng: 12.475, lat: 41.906 },
          categoryIds: [],
          introduction: `The **Ara Pacis** is an altar to Peace. ${"Its reliefs show a procession. ".repeat(10)}`,
          mainImage: {
            id: "File:Ara Pacis.jpg",
            commonsPageUrl: "https://commons.wikimedia.org/wiki/File:Ara_Pacis.jpg",
            thumbnailUrl: "https://upload.wikimedia.org/wikipedia/commons/ara.jpg",
            originalImageUrl: "https://upload.wikimedia.org/wikipedia/commons/ara.jpg",
            license: "CC BY-SA 4.0",
            attribution: "Wikimedia Commons",
          },
        },
      ],
    }),
  };
  return {
    visitorContent: createVisitorContent({
      online: {
        ...online,
        getPeople: async () => [{ slug: "augustus", wikidataId: "Q1405" }],
        getStory: async () => null,
        getPerson: async () => null,
        getPersonBySlug: async (slug: string) =>
          slug === "augustus"
            ? {
                id: "internal-augustus",
                slug,
                name: "Augustus",
                textFormat: "markdown" as const,
                content: {
                  description: [
                    { text: "The **first** emperor.", sourceIds: ["en"] },
                    { text: "He rebuilt Rome.", sourceIds: ["en"] },
                  ] as [
                    { text: string; sourceIds: string[] },
                    { text: string; sourceIds: string[] },
                  ],
                  curiosities: [],
                },
                sources: [],
                linkedPois: [{ id: "0b6f3c1e-8c1a-4a55-9a51-1c2f8f7c9d10", city: "rome" } as never],
                updatedAt: "2026-01-01T00:00:00Z",
              }
            : null,
      },
      local: publicCatalog,
    }),
  };
});
vi.mock("@/server/publicCatalog", () => ({
  publicCatalog: {
    getCatalogCity: () => "rome",
    getStoryContent: () => undefined,
    getPerson: () => undefined,
    getPersonBySlug: () => undefined,
    getPois: () => [
      {
        id: "local-place",
        city: "rome",
        name: "Local place",
        coordinates: { lng: 12.5, lat: 41.9 },
      },
    ],
    getCategoryDefinitions: () => [],
  },
}));

import { getURLFromRedirectError } from "next/dist/client/components/redirect";
import { renderToStaticMarkup } from "react-dom/server";
import PersonPage, { generateMetadata as personPageMetadata } from "@/app/people/[slug]/page";
import sitemap from "@/app/sitemap";
import RomePage, { generateMetadata } from "./page";

const propsFor = (path: string) => {
  const url = new URL(path, "https://www.explorewithmira.app");
  const slug = url.pathname.split("/").slice(2).filter(Boolean).map(decodeURIComponent);
  return {
    params: Promise.resolve(slug.length ? { slug } : {}),
    searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
  };
};

const redirectOf = (path: string) =>
  RomePage(propsFor(path)).then(
    () => null,
    (error) => getURLFromRedirectError(error),
  );

describe("Rome link previews", () => {
  it("describes a shared place with its name, Story excerpt, image and canonical link", async () => {
    const metadata = await generateMetadata(propsFor("/rome/ara-pacis"));
    expect(metadata).toMatchObject({
      title: "Ara Pacis",
      alternates: { canonical: "/rome/ara-pacis" },
      openGraph: {
        title: "Ara Pacis",
        url: "/rome/ara-pacis",
        images: [
          { url: "https://upload.wikimedia.org/wikipedia/commons/ara.jpg", alt: "Ara Pacis" },
        ],
      },
    });
    expect(metadata.description).toMatch(/^The Ara Pacis is an altar to Peace\. .*…$/);
    expect(metadata.description!.length).toBeLessThanOrEqual(160);
  });

  it("falls back to the city preview for unknown places", async () => {
    const metadata = await generateMetadata(propsFor("/rome/missing-place"));
    expect(metadata).toMatchObject({ title: "Rome", alternates: { canonical: "/rome" } });
  });
});

describe("Person links", () => {
  it("points a map link with an open Person to the Person's page", async () => {
    expect(await generateMetadata(propsFor("/rome?person=augustus"))).toMatchObject({
      title: "Augustus",
      description: "The first emperor.",
      alternates: { canonical: "/people/augustus" },
    });
  });

  it("gives the Person page its own metadata and links to their places", async () => {
    const params = Promise.resolve({ slug: "augustus" });
    expect(await personPageMetadata({ params })).toMatchObject({
      alternates: { canonical: "/people/augustus" },
    });
    const html = renderToStaticMarkup(await PersonPage({ params }));
    expect(html).toContain("He rebuilt Rome.");
    expect(html).toContain('href="/rome/ara-pacis"');
    expect(html).toContain("https://www.wikidata.org/wiki/Q1405");
  });

  it("answers an unknown Person with a 404", async () => {
    await expect(PersonPage({ params: Promise.resolve({ slug: "nobody" }) })).rejects.toMatchObject(
      {
        digest: "NEXT_HTTP_ERROR_FALLBACK;404",
      },
    );
  });
});

describe("Rome place links", () => {
  it.each([
    [
      "/rome?poi=ara-pacis&person=augustus&utm_source=x",
      "/rome/ara-pacis?person=augustus&utm_source=x",
    ],
    ["/rome?poiId=0b6f3c1e-8c1a-4a55-9a51-1c2f8f7c9d10", "/rome/ara-pacis"],
    ["/rome/0b6f3c1e-8c1a-4a55-9a51-1c2f8f7c9d10", "/rome/ara-pacis"],
    ["/rome/missing-place?person=augustus", "/rome?person=augustus"],
    ["/rome?poi=missing-place", "/rome"],
  ])("moves %s to %s", async (from, to) => {
    expect(await redirectOf(from)).toBe(to);
  });

  it.each(["/rome", "/rome/ara-pacis", "/rome/local-place?person=augustus"])(
    "opens %s as it is",
    async (path) => {
      expect(await redirectOf(path)).toBeNull();
    },
  );
});

describe("sitemap", () => {
  it("lists the homepage, the map and every place on the map", async () => {
    expect((await sitemap()).map(({ url }) => url)).toEqual([
      "https://www.explorewithmira.app",
      "https://www.explorewithmira.app/rome",
      "https://www.explorewithmira.app/rome/ara-pacis",
      "https://www.explorewithmira.app/rome/local-place",
      "https://www.explorewithmira.app/people/augustus",
    ]);
  });
});
