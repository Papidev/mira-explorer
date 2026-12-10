import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { Person } from "@/app/components/Person";
import { MiraLogo } from "@/app/components/ui/MiraLogo";
import { visitorContent } from "@/server/visitorContent";
import { poiPath } from "@/utils/poiLink";
import { toJsonLdScript } from "@/app/rome/poiJsonLd";
import { personJsonLd, personMetadata } from "../personMetadata";

type Props = { params: Promise<{ slug: string }> };

// Shared by the metadata and the page. An outage is an error, so it is never indexed as a page.
const readPerson = cache(async (slug: string) => {
  await connection();
  const found = await visitorContent.personPage(slug);
  if (found.status === "unavailable") throw new Error("Visitor content is unavailable.");
  if (found.status === "not-found") notFound();
  return found;
});

export const generateMetadata = async ({ params }: Props): Promise<Metadata> =>
  personMetadata((await readPerson((await params).slug)).person);

const cityName = (city: string) => city.charAt(0).toUpperCase() + city.slice(1);

const PersonPage = async ({ params }: Props) => {
  const { person, wikidataId, places } = await readPerson((await params).slug);

  return (
    <div className="mx-auto max-w-2xl px-5 py-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdScript(personJsonLd(person, wikidataId)) }}
      />
      <header>
        <Link
          href="/"
          aria-label="Mira home"
          className="focus-visible:outline-focus inline-flex items-baseline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <MiraLogo size="small" />
        </Link>
      </header>
      <main className="mt-8 space-y-6">
        <h1 className="font-serif text-4xl tracking-tight">{person.name}</h1>
        <Person person={person} />
        {places.map(({ city, pois }) => (
          <section key={city} aria-labelledby={`places-${city}`}>
            <h2 id={`places-${city}`} className="font-serif text-2xl tracking-tight">
              Places in {cityName(city)}
            </h2>
            <ul className="mt-3 space-y-2">
              {pois.map((poi) => (
                <li key={poi.id}>
                  <Link
                    href={poiPath(city, poi)}
                    className="text-link decoration-link-line hover:text-link-hover focus-visible:outline-focus rounded-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    {poi.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </div>
  );
};

export default PersonPage;
