import type { Metadata } from "next";
import { siteOpenGraph, siteUrl, toMetaDescription } from "@/app/site";
import type { PublicPerson } from "@/server/person/types";
import { personPath } from "@/utils/poiLink";

const slugOf = (person: PublicPerson) => person.slug ?? person.id;

// Biographies may be Markdown; metadata and structured data stay plain text.
const personDescription = (person: PublicPerson) =>
  toMetaDescription(
    person.description[0]
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[*_#>`]/g, "")
      .replace(/\s+/g, " ")
      .trim(),
  );

export const personMetadata = (person: PublicPerson): Metadata => {
  const description = personDescription(person);
  const url = personPath(slugOf(person));
  return {
    title: person.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      ...siteOpenGraph,
      title: person.name,
      description,
      url,
      ...(person.image ? { images: [{ url: person.image.thumbnailUrl, alt: person.name }] } : {}),
    },
  };
};

/** schema.org description of a Person, for search engines. */
export const personJsonLd = (person: PublicPerson, wikidataId?: string) => {
  const sameAs = [
    ...(wikidataId ? [`https://www.wikidata.org/wiki/${wikidataId}`] : []),
    ...(person.wikipediaSources ?? []).map(({ url }) => url),
  ];
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    description: personDescription(person),
    url: `${siteUrl}${personPath(slugOf(person))}`,
    ...(person.image ? { image: person.image.thumbnailUrl } : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
};
