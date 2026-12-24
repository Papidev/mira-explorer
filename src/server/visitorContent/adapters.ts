import type { PublishedCityPreview, PublishedPerson, PublishedPoiDetail } from "@mira/shared";
import type { Poi } from "@/types/Poi";
import { POI_SUBCATEGORIES, type PoiCategoryDefinition } from "@/types/PoiCategory";
import type { PublicPerson } from "@/server/person/types";
import { toPublicStoryContent } from "@/server/storyWorkflow/storyContent";
import { toWikipediaSources } from "@/server/wikipediaSources";

export const toVisitorCity = (city: PublishedCityPreview) => ({
  pois: city.pois.map(({ categoryIds, mainImage, introduction, wikidataId, ...poi }): Poi => ({
    ...poi,
    ...(wikidataId ? { wikidataId } : {}),
    categories: categoryIds,
    // Preview text stays plain; the detail renderer handles the full Markdown.
    previewDescription: introduction
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_#>`]/g, "")
      .replace(/\s+/g, " ")
      .trim(),
    ...(mainImage ? { mainImageUrl: mainImage.thumbnailUrl } : {}),
  })),
  categoryDefinitions: city.categoryDefinitions.map(
    ({ parentId, ...category }): PoiCategoryDefinition => {
      // Online categories do not say which others they replace, such as Church for a Basilica.
      const supersedes = POI_SUBCATEGORIES.find(({ name }) => name === category.id)?.supersedes;
      return {
        ...category,
        ...(parentId ? { parent: parentId } : {}),
        ...(supersedes?.length ? { supersedes: [...supersedes] } : {}),
      };
    },
  ),
});

export const toVisitorStory = (detail: PublishedPoiDetail) => ({
  ...toPublicStoryContent({
    ...detail.story,
    wikipediaSources: toWikipediaSources(detail.sources),
  }),
  // Online references are already resolved and validated at publication time.
  relatedPeople: detail.story.relatedPeople.map(({ personId, name }) => ({ personId, name })),
});

export const toVisitorPerson = (person: PublishedPerson): PublicPerson => ({
  id: person.id,
  ...(person.slug ? { slug: person.slug } : {}),
  name: person.name,
  textFormat: person.textFormat,
  description: person.content.description.map(({ text }) => text) as [string, string],
  curiosities: person.content.curiosities.map(({ text }) => text),
  ...(person.image ? { image: person.image } : {}),
  birthDate: person.content.birthDate,
  deathDate: person.content.deathDate,
  wikipediaSources: toWikipediaSources(person.sources),
});
