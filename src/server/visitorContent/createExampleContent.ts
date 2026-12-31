import type { PublishedImage } from "@mira/shared";
import type { createPublicCatalog } from "@/server/publicCatalog";
import { compareBirthDates } from "@/utils/compareBirthDates";
import { findLinkedPoi } from "@/utils/poiLink";

const notFound = { status: "not-found" } as const;

/**
 * The repository's example places, for a clone running in development without a content database.
 * Same interface as `createVisitorContent`; the two are never combined.
 */
export const createExampleContent = (catalog: ReturnType<typeof createPublicCatalog>) => {
  const placesOf = (personId: string) => {
    const city = catalog.getCatalogCity();
    return catalog
      .getPois(city)
      .filter(({ id }) =>
        catalog
          .getStoryContent(city, id)
          ?.relatedPeople.some((related) => related.personId === personId),
      );
  };

  return {
    map: async (city: string) => {
      const pois = catalog.getPois(city);
      return {
        status: "found" as const,
        pois,
        categoryDefinitions: catalog.getCategoryDefinitions(),
        mainImages: {} as Record<string, PublishedImage>,
        // Example places are not publications, so the site shows no totals.
        publishedCounts: { places: 0, people: 0 },
        isExample: true,
        findLinkedPoi: (link: string | null | undefined) => findLinkedPoi(pois, link),
      };
    },

    story: async (city: string, poiId: string) => {
      const storyContent = catalog.getStoryContent(city, poiId);
      if (!storyContent) return notFound;
      return {
        status: "found" as const,
        story: {
          storyContent: {
            ...storyContent,
            relatedPeople: storyContent.relatedPeople
              .map((person) => ({
                person,
                profile: person.personId ? catalog.getPerson(person.personId) : undefined,
              }))
              .sort((left, right) =>
                compareBirthDates(left.profile?.birthDate, right.profile?.birthDate),
              )
              .map(({ person, profile }) => ({
                ...person,
                ...(profile ? { slug: profile.id } : {}),
              })),
          },
          detail: null,
          // The map's previews data is skipped on touch phones, so the panel's image comes from here.
          mainImageUrl: catalog.getPois(city).find(({ id }) => id === poiId)?.mainImageUrl,
        },
      };
    },

    person: async (
      ref: { id: string } | { slug: string },
      { city, poiId }: { city?: string; poiId?: string } = {},
    ) => {
      const person = "slug" in ref ? catalog.getPersonBySlug(ref.slug) : catalog.getPerson(ref.id);
      return person &&
        placesOf(person.id).some(
          (poi) => (!city || poi.city === city) && (!city || !poiId || poi.id === poiId),
        )
        ? { status: "found" as const, person: { ...person, slug: person.id }, detail: null }
        : notFound;
    },

    personPage: async (slug: string) => {
      const person = catalog.getPersonBySlug(slug);
      const pois = person ? placesOf(person.id) : [];
      return person && pois.length
        ? {
            status: "found" as const,
            person: { ...person, slug: person.id },
            wikidataId: undefined,
            places: [{ city: catalog.getCatalogCity(), pois }],
          }
        : notFound;
    },

    peopleSlugs: async () => {
      const city = catalog.getCatalogCity();
      return [
        ...new Set(
          catalog
            .getPois(city)
            .flatMap(({ id }) => catalog.getStoryContent(city, id)?.relatedPeople ?? [])
            .flatMap(({ personId }) => (personId && catalog.getPerson(personId) ? [personId] : [])),
        ),
      ];
    },
  };
};
