import { poiPath } from "@/utils/poiLink";
import { AppVersion } from "@/app/components/ui/AppVersion";
import {
  ArrowLongRightIcon,
  ArrowRightIcon,
  BuildingLibraryIcon,
  PaintBrushIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { visitorContent } from "@/server/visitorContent";
import { WorkInProgressNotice } from "@/app/components/ui/WorkInProgress";
import { HomeHeroStory } from "@/app/components/HomeHeroStory";
import { ImageAttribution } from "@/app/components/ImageAttribution";
import { MapShowcase } from "@/app/components/MapShowcase";
import { MiraLogo } from "@/app/components/ui/MiraLogo";
import { ThemeSwitch } from "@/app/components/ui/ThemeSwitch";
import { GitHubMark } from "@/app/components/ui/GitHubMark";
import { HomeCuriosity } from "@/app/components/HomeCuriosity";
import { HomeNumbers } from "@/app/components/HomeNumbers";
import { RomeCta } from "@/app/components/ui/RomeCta";
import { siteOpenGraph } from "@/app/site";
import { Suspense } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    ...siteOpenGraph,
    title: "Mira",
    description: "Explore cities through history, art, and culture.",
    url: "/",
  },
};

// Picks by online slug. Missing or failed online reads hide them.
const readPicks = async () => {
  await connection();
  const map = await visitorContent.map("rome");
  if (map.status !== "found") return [];
  return ["castel-sant-angelo", "piazza-navona", "chiostro-del-bramante", "forum-boarium"].flatMap(
    (slug) => {
      const poi = map.findLinkedPoi(slug);
      const mainImage = poi && map.mainImages[poi.id];
      return poi && mainImage ? [{ poi, mainImage }] : [];
    },
  );
};

const Home = async () => {
  const picks = await readPicks();
  const cover = picks.find(({ poi }) => poi.slug === "castel-sant-angelo");
  const discoveries = picks.filter((pick) => pick !== cover);

  return (
    <div className="bg-canvas text-ink min-h-screen">
      <a
        href="#main-content"
        className="bg-surface sr-only rounded-lg p-3 focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-20"
      >
        Skip to content
      </a>
      <header className="bg-hero-start text-ink">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 pt-3 sm:px-8 sm:pt-8 sm:pb-5 lg:px-12">
          <div className="flex items-baseline-last gap-7">
            <Link
              href="/"
              aria-label="Mira home"
              className="focus-visible:outline-accent flex items-baseline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <MiraLogo size="large" />
            </Link>
            <p className="border-line-strong text-ink-subtle hidden border-l pl-7 text-sm/6 sm:block">
              Art, history, and
              <br />
              the places between.
            </p>
            {/* Beside the logo on large screens, where the hero photo fills the right corner. */}
            <div className="hidden self-center lg:flex">
              <WorkInProgressNotice />
            </div>
          </div>
          {/* Sits above the hero photo, which rises into the header on large screens. Below lg
              it shares the logo's font size so the em nudge centres it on the "mira" letters
              rather than on the taller bird. */}
          <div className="relative z-10 flex items-center gap-3 text-[2.75rem] max-lg:translate-y-[0.22em] sm:text-[4.25rem] lg:self-start">
            <div className="flex lg:hidden">
              <WorkInProgressNotice />
            </div>
            <ThemeSwitch />
          </div>
        </div>
      </header>

      <main id="main-content">
        <div className="from-hero-start to-hero-end text-ink relative isolate bg-linear-to-b">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,var(--color-hero-dots)_1px,transparent_1px)] mask-[linear-gradient(to_bottom,transparent,black_20%,transparent_100%)] bg-size-[20px_20px]"
          />
          <section
            aria-labelledby="hero-title"
            className="mx-auto grid max-w-7xl items-start gap-y-4 px-5 pt-4 pb-10 sm:gap-y-6 sm:px-8 sm:pt-8 sm:pb-12 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:px-12 lg:pt-10"
          >
            <div>
              <p className="text-ink-muted flex items-center gap-2 text-xs/5 font-semibold tracking-[0.12em] uppercase sm:gap-3 sm:tracking-[0.2em]">
                <span
                  className="bg-brand h-1 w-6 shrink-0 rounded-full sm:w-10"
                  aria-hidden="true"
                />
                A city waiting to be discovered
              </p>
              <h1
                id="hero-title"
                className="text-ink mt-1 max-w-xl font-serif text-[2.5rem] leading-[1.08] tracking-tight sm:mt-6 sm:text-6xl lg:text-7xl"
              >
                Every place has a{" "}
                <span className="text-story-emphasis decoration-brand italic underline decoration-4 underline-offset-8">
                  story.
                </span>
              </h1>
            </div>

            {cover && <HomeHeroStory cover={cover} href={poiPath("rome", cover.poi)} />}

            <div className="lg:col-start-1">
              <div className="text-ink-muted space-y-4 text-base/7 sm:text-lg/8">
                <p>
                  The landmarks draw you in. The unexpected discoveries make a city your own.
                  Explore the places you came to see and the quiet corners you might have missed.
                </p>
                <p>
                  Discover the history of each place and the people connected to it. Open their
                  profiles for a quick introduction to their lives, with Wikipedia links to find out
                  more.
                </p>
              </div>
              <ul
                aria-label="Mira's focus"
                className="text-ink mt-6 flex flex-wrap justify-center gap-x-4 gap-y-3 text-base/8 font-semibold tracking-tight sm:justify-start sm:gap-x-6 sm:text-2xl/8"
              >
                {[
                  { label: "Art", Icon: PaintBrushIcon },
                  { label: "History", Icon: BuildingLibraryIcon },
                  { label: "Culture", Icon: SparklesIcon },
                ].map(({ label, Icon }) => (
                  <li key={label} className="flex items-center gap-1.5 sm:gap-2">
                    <span className="bg-brand text-atlas dark:text-brand flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9 dark:bg-white/10 dark:ring-1 dark:ring-white/20">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
              <p className="text-ink-muted mt-6 max-w-md text-base/7 sm:text-lg/8">
                <strong className="text-story-emphasis font-semibold">Mira begins in Rome.</strong>{" "}
                More cities will follow.
              </p>
              <div className="max-lg:hidden">
                <RomeCta placement="hero" className="mt-6" />
                <p className="text-ink-subtle mt-4 text-base">
                  From your doorstep, or from anywhere.
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="bg-[linear-gradient(to_bottom,var(--color-hero-end)_8rem,var(--color-atlas-mist)_40rem,var(--color-canvas)_100%)]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <MapShowcase />

            <Suspense>
              <HomeNumbers />
            </Suspense>

            <HomeCuriosity />

            <section
              aria-labelledby="shared-knowledge-title"
              className="border-brand grid gap-5 border-b-2 py-10 sm:py-14 lg:grid-cols-[1fr_1.5fr] lg:gap-16"
            >
              <div>
                <p className="text-accent text-xs/5 font-semibold tracking-[0.2em] uppercase">
                  Behind the Stories
                </p>
                <h2
                  id="shared-knowledge-title"
                  className="mt-3 max-w-sm font-serif text-3xl tracking-tight sm:text-4xl"
                >
                  Open knowledge, powered by AI.
                </h2>
                <span aria-hidden="true" className="bg-brand mt-3 block h-1 w-10 rounded-full" />
              </div>
              <div className="text-ink-muted max-w-2xl space-y-4 text-base/7 sm:text-lg/8">
                <p>
                  Every Story starts from{" "}
                  <strong className="text-story-emphasis font-semibold">open knowledge</strong>:
                  articles, structured data, images, and maps shared freely by volunteer communities
                  around the world.
                </p>
                <ul className="grid gap-x-6 gap-y-4 py-2 sm:grid-cols-2" aria-label="Data sources">
                  {[
                    {
                      name: "Wikipedia",
                      href: "https://www.wikipedia.org/",
                      logo: "/icons/wikipedia-w.svg",
                      // The black "W" disappears on dark backgrounds.
                      darkInvert: true,
                    },
                    {
                      name: "Wikidata",
                      href: "https://www.wikidata.org/",
                      logo: "/icons/wikidata.svg",
                    },
                    {
                      name: "Wikimedia Commons",
                      href: "https://commons.wikimedia.org/",
                      logo: "/icons/wikimedia-commons.svg",
                    },
                    {
                      name: "OpenStreetMap",
                      href: "https://www.openstreetmap.org/",
                      logo: "/icons/openstreetmap.png",
                    },
                  ].map(({ name, href, logo, darkInvert }) => (
                    <li key={name}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-ink decoration-line-strong hover:text-ink focus-visible:outline-focus flex items-center gap-3 rounded-sm text-base font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2"
                      >
                        <Image
                          src={logo}
                          unoptimized
                          alt=""
                          width={36}
                          height={36}
                          className={`size-9 shrink-0 object-contain ${darkInvert ? "dark:invert" : ""}`}
                        />
                        {name}
                      </a>
                    </li>
                  ))}
                </ul>
                <p>
                  <strong className="text-story-emphasis font-semibold">
                    AI is our power assistant.
                  </strong>{" "}
                  It reads these sources in several languages, drafts Stories for hundreds of
                  places, and finds the people who connect them. That is how Mira can cover a whole
                  city, outskirts included, and still go deep on every place.
                </p>
                <p>
                  The facts always come from the sources. Every Story stays grounded in them, and
                  Wikipedia is one click away.
                </p>
              </div>
            </section>

            {discoveries.length > 0 && (
              <section aria-labelledby="discoveries-title" className="py-12 sm:py-16">
                <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-accent text-xs/5 font-semibold tracking-[0.2em] uppercase">
                      Start with a little curiosity
                    </p>
                    <h2
                      id="discoveries-title"
                      className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl"
                    >
                      Where will your curiosity take you?
                    </h2>
                    <span
                      aria-hidden="true"
                      className="bg-brand mt-3 block h-1 w-10 rounded-full"
                    />
                  </div>
                  <Link
                    href="/rome"
                    className="group text-accent focus-visible:outline-accent inline-flex items-center gap-2 rounded-sm py-1 text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                  >
                    See the map{" "}
                    <ArrowRightIcon
                      className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
                <div className="grid gap-8 sm:grid-cols-3">
                  {discoveries.map(({ poi, mainImage }) => (
                    <article key={poi.id}>
                      <Link
                        href={poiPath("rome", poi)}
                        className="group focus-visible:outline-focus block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4"
                      >
                        <div className="bg-surface-muted relative aspect-4/3 overflow-hidden rounded-xl">
                          <Image
                            src={mainImage.thumbnailUrl}
                            alt={poi.name}
                            fill
                            sizes="(min-width: 640px) 33vw, 100vw"
                            className="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                          />
                          <span
                            aria-hidden="true"
                            className="bg-brand absolute right-3 bottom-3 flex size-10 items-center justify-center rounded-tl-2xl rounded-tr-md rounded-br-2xl rounded-bl-md text-zinc-900 shadow-sm transition-colors"
                          >
                            <ArrowLongRightIcon
                              className="size-7 -rotate-45 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                              strokeWidth={1.5}
                            />
                          </span>
                        </div>
                        <h3 className="group-hover:text-ink mt-4 font-serif text-2xl/7 tracking-tight">
                          {poi.name}
                        </h3>
                        <p className="text-ink-muted mt-2 line-clamp-3 text-base/7">
                          {poi.previewDescription}
                        </p>
                      </Link>
                      <p className="text-ink-subtle mt-3 text-xs/5">
                        Photo: <ImageAttribution text={mainImage.attribution} /> ·{" "}
                        <a
                          href={mainImage.commonsPageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="decoration-line-strong hover:text-ink focus-visible:outline-focus rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                          {mainImage.license} ↗
                        </a>
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        <section
          aria-labelledby="final-cta-title"
          className="bg-atlas-deep dark:from-canvas dark:to-atlas-deep text-white [--color-accent:var(--color-brand)] dark:bg-linear-to-b dark:to-70%"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
            <div>
              <h2 id="final-cta-title" className="font-serif text-3xl tracking-tight sm:text-4xl">
                Rome is waiting.
              </h2>
              <p className="mt-3 max-w-md text-base/7 text-white/85 sm:text-lg/8">
                Open the map and follow the first story that catches your eye.
              </p>
            </div>
            <RomeCta placement="final" />
          </div>
        </section>
      </main>

      <footer className="border-brand text-ink-subtle mx-auto flex max-w-7xl flex-wrap items-baseline justify-between gap-3 border-t-2 px-5 py-6 text-xs sm:px-8 lg:px-12">
        <div className="border-line flex basis-full flex-wrap items-center justify-between gap-4 border-b pb-5">
          <p className="text-ink-muted text-sm">
            Mira is an open project by{" "}
            <a
              href="https://github.com/Papidev"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ink focus-visible:outline-focus rounded-sm font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Papidev
            </a>
            . Curious how it&apos;s made?
          </p>
          <a
            href="https://github.com/Papidev/mira-explorer"
            target="_blank"
            rel="noopener noreferrer"
            className="border-line-strong text-ink hover:bg-surface-muted focus-visible:outline-focus inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <GitHubMark className="size-5" />
            View on GitHub
          </a>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <Link
            href="/"
            aria-label="Mira home"
            className="focus-visible:outline-focus inline-flex items-baseline rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <MiraLogo size="small" />
          </Link>
          <p>Art, history, and the places between.</p>
        </div>
        <div className="flex items-baseline gap-3">
          <p>Mira is taking shape. Begin with Rome.</p>
          <AppVersion />
        </div>
        {/* Licence credits for the source logos in "Behind the Stories". */}
        <p className="basis-full">
          Map and place data © OpenStreetMap contributors. OpenStreetMap and Wikimedia Commons
          logos: Ken Vermette and Wikimedia Foundation, respectively, under{" "}
          <a
            href="https://creativecommons.org/licenses/by-sa/3.0/"
            target="_blank"
            rel="noopener noreferrer"
            className="focus-visible:outline-focus rounded-sm underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            CC BY-SA 3.0
          </a>
          .
        </p>
      </footer>
    </div>
  );
};

export default Home;
