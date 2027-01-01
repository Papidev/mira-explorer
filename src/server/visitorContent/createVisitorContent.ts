import { z } from "zod";
import type { PublishedCityPreview, PublishedPerson, PublishedPoiDetail } from "@mira/shared";
import { compareBirthDates } from "@/utils/compareBirthDates";
import { findLinkedPoi } from "@/utils/poiLink";
import { toVisitorCity, toVisitorPerson, toVisitorStory } from "./adapters";

type OnlineReads = {
  getPeople: () => Promise<{ slug: string; wikidataId: string }[]>;
  getCity: (city: string) => Promise<PublishedCityPreview>;
  getStory: (id: string) => Promise<PublishedPoiDetail | null>;
  getPerson: (id: string) => Promise<PublishedPerson | null>;
  getPersonBySlug: (slug: string) => Promise<PublishedPerson | null>;
};

const notFound = { status: "not-found" } as const;
const unavailable = { status: "unavailable" } as const;

const toMap = (published: PublishedCityPreview) => {
  const visitorCity = toVisitorCity(published);
  return {
    status: "found" as const,
    ...visitorCity,
    /** POIs' main images with their credits, by POI ID; map POIs carry only the URL. */
    mainImages: Object.fromEntries(
      published.pois.flatMap(({ id, mainImage }) => (mainImage ? [[id, mainImage]] : [])),
    ),
    publishedCounts: { places: published.pois.length, people: published.peopleCount ?? 0 },
    /** Only the repository's example places set this, so the site can label them. */
    isExample: false,
    /** The POI a link names by slug or ID; see `findLinkedPoi`. */
    findLinkedPoi: (link: string | null | undefined) => findLinkedPoi(visitorCity.pois, link),
  };
};

/**
 * What visitors can reach: online publications only. A failed online read is `unavailable`.
 * `createExampleContent` offers the same interface over the repository's example places.
 */
export const createVisitorContent = (online: OnlineReads) => {
  // Every page reads the map, and preparing over 1,000 places took half of a page's CPU. The cached
  // read returns the same object until content changes, so each version is prepared once.
  const maps = new WeakMap<PublishedCityPreview, ReturnType<typeof toMap>>();

  const findStory = async (city: string, poiId: string) => {
    if (!z.uuid().safeParse(poiId).success) return null;
    const detail = await online.getStory(poiId);
    return detail && detail.city === city ? { storyContent: toVisitorStory(detail), detail } : null;
  };

  // Related People run oldest to newest by birth year, unknown dates first.
  const withPeopleByBirth = async (story: NonNullable<Awaited<ReturnType<typeof findStory>>>) => {
    const datedPeople = await Promise.all(
      story.storyContent.relatedPeople.map(async (person) => {
        const profile = await online.getPerson(person.personId);
        return {
          person: { ...person, ...(profile ? { slug: profile.slug ?? profile.id } : {}) },
          birthDate: profile?.content.birthDate,
        };
      }),
    );
    return {
      ...story,
      storyContent: {
        ...story.storyContent,
        relatedPeople: datedPeople
          .sort((left, right) => compareBirthDates(left.birthDate, right.birthDate))
          .map(({ person }) => person),
      },
    };
  };

  const findPerson = async (
    ref: { id: string } | { slug: string },
    { city, poiId }: { city?: string; poiId?: string },
  ) => {
    const parent = city && poiId ? await findStory(city, poiId) : undefined;
    if (city && poiId && !parent) return null;
    const detail =
      "slug" in ref ? await online.getPersonBySlug(ref.slug) : await online.getPerson(ref.id);
    return detail &&
      (!city || detail.linkedPois.some((poi) => poi.city === city)) &&
      (!parent || parent.storyContent.relatedPeople.some(({ personId }) => personId === detail.id))
      ? { person: toVisitorPerson(detail), detail }
      : null;
  };

  const readMap = async (city: string) => {
    let published: PublishedCityPreview;
    try {
      published = await online.getCity(city);
    } catch {
      return unavailable;
    }
    const map = maps.get(published) ?? toMap(published);
    maps.set(published, map);
    return map;
  };

  return {
    map: readMap,

    /** A POI's visible Story, by POI ID. */
    story: async (city: string, poiId: string) => {
      try {
        const story = await findStory(city, poiId);
        return story
          ? { status: "found" as const, story: await withPeopleByBirth(story) }
          : notFound;
      } catch {
        return unavailable;
      }
    },

    /** A Person by ID or slug; with a city and POI, only one of that visible Story's Related People. */
    person: async (
      ref: { id: string } | { slug: string },
      context: { city?: string; poiId?: string } = {},
    ) => {
      try {
        const found = await findPerson(ref, context);
        return found ? { status: "found" as const, ...found } : notFound;
      } catch {
        return unavailable;
      }
    },

    /** A Person's page: the profile and the visible places connected to them, by city. */
    personPage: async (slug: string) => {
      try {
        const found = await findPerson({ slug }, {});
        if (!found) return notFound;
        const { detail, person } = found;
        const places = await Promise.all(
          [...new Set(detail.linkedPois.map(({ city }) => city))].map(async (city) => {
            const map = await readMap(city);
            if (map.status !== "found") throw new Error("Visitor content is unavailable.");
            return {
              city,
              pois: map.pois.filter(({ id }) => detail.linkedPois.some((poi) => poi.id === id)),
            };
          }),
        );
        return {
          status: "found" as const,
          person,
          wikidataId: (await online.getPeople()).find((listed) => listed.slug === slug)?.wikidataId,
          places: places.filter(({ pois }) => pois.length),
        };
      } catch {
        return unavailable;
      }
    },

    /** Slugs of every Person with a page. */
    peopleSlugs: async () => (await online.getPeople()).map(({ slug }) => slug),
  };
};
