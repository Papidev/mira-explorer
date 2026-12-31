import { MapPinIcon, UsersIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import Link from "next/link";
import { GitHubMark } from "@/app/components/ui/GitHubMark";
import { MiraLogo } from "@/app/components/ui/MiraLogo";
import { AppVersion } from "@/app/components/ui/AppVersion";
import { ThemeSwitch } from "@/app/components/ui/ThemeSwitch";
import { WorkInProgressNotice } from "@/app/components/ui/WorkInProgress";
import { CityTitle } from "./CityTitle";

// A slim site bar holds the Mira logo, which leads home, and the app tools; the city titles the
// row below. Separate rows keep the two serif names from reading as one title. On phones the rows
// dissolve into a single one, with only the bird, Rome and the theme switch, so the map gets the
// screen.
type Props = {
  counts?: { places: number; people: number };
  /** The map shows the repository's example places, as in a clone without a database. */
  isExample?: boolean;
  /** The page opens on a place or Person, whose name is then the page's h1. */
  detailsOpen?: boolean;
};

export const RomeHeader = ({ counts, isExample = false, detailsOpen = false }: Props) => (
  <header className="bg-atlas max-sm:border-brand relative isolate overflow-hidden border-b border-white/15 text-white max-sm:border-b-2">
    <div
      aria-hidden="true"
      className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_72%_100%,var(--color-atlas-glow),transparent_65%),radial-gradient(circle_at_center,#ffffff28_1px,transparent_1px)] bg-size-[auto,16px_16px]"
    />
    <div className="max-sm:flex max-sm:items-center max-sm:gap-4 max-sm:px-4 max-sm:py-3">
      <div className="items-center justify-between border-b border-white/15 bg-black/20 py-1.5 pr-4 pl-7 max-sm:contents sm:flex">
        {/* The bird stands taller than the wordmark: lift the logo so "mira" is centred
          like the other text (cap height to baseline). */}
        <Link
          href="/"
          aria-label="Mira home"
          className="focus-visible:outline-brand relative flex rounded-sm transition-opacity after:absolute after:-inset-x-1.5 after:-inset-y-2.5 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 max-sm:after:-inset-1.5 [&>[role=img]]:-translate-y-[0.11em] [&>[role=img]]:leading-none max-sm:[&>[role=img]]:text-[1.875rem]/none"
        >
          <MiraLogo size="small" tone="dark" birdOnlyOnMobile />
        </Link>
        <div className="flex items-center gap-4 max-sm:order-last max-sm:-my-0.5">
          <span className="hidden lg:inline-flex [&>span]:text-white/70">
            <AppVersion />
          </span>
          {/* Below lg the map note takes over. */}
          <WorkInProgressNotice tone="dark" mapNoteBelowLg />
          <a
            href="https://github.com/Papidev/mira-explorer"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View on GitHub"
            title="View on GitHub"
            className="focus-visible:outline-brand relative shrink-0 rounded-full text-white/85 transition-colors after:absolute after:-inset-2 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 max-sm:hidden"
          >
            <GitHubMark className="size-5" />
          </a>
          <ThemeSwitch tone="dark" />
        </div>
      </div>
      {/* Text boxes are trimmed to cap height and baseline so flex centres the letters, not the
        font's line box. */}
      <div className="items-center gap-6 pt-6 pr-4 pb-4 pl-7 max-sm:contents sm:flex">
        <div className="flex items-center gap-2 max-sm:flex-1 max-sm:justify-center sm:gap-3">
          <Image
            src="/icons/cities/rome.svg"
            unoptimized
            alt=""
            width={48}
            height={32}
            className="h-auto w-12 shrink-0 sm:w-16"
          />
          {/* The rule is as tall as the letters of "Rome", and the tagline is centred on them. */}
          <div className="flex gap-6">
            <div className="relative">
              <p className="text-brand mb-1.5 text-[9px]/3 font-bold tracking-[0.24em] uppercase max-sm:[text-box:trim-both_cap_alphabetic] sm:absolute sm:bottom-full sm:mb-2">
                Italy
              </p>
              <CityTitle
                citySlug="rome"
                detailsOpen={detailsOpen}
                className="font-serif text-4xl/none tracking-tight [text-box:trim-both_cap_alphabetic] sm:text-5xl/none"
              >
                Rome
              </CityTitle>
            </div>
            <div className="hidden items-center border-l border-white/30 pl-6 lg:flex">
              <p className="text-sm/5 text-white/90 [text-box:trim-both_cap_alphabetic]">
                Every place worth knowing, in Rome and beyond its walls.
              </p>
            </div>
          </div>
        </div>
        {isExample && (
          <p className="bg-brand ml-auto hidden shrink-0 rounded-md px-3 py-1.5 text-sm/5 text-black sm:block">
            <strong className="font-semibold">Example places</strong> · no database connected
          </p>
        )}
        {counts && (
          <div className="ml-auto hidden shrink-0 items-baseline gap-3 rounded-md bg-white/10 px-3 py-1.5 text-sm/5 tabular-nums sm:flex">
            <span className="flex items-baseline gap-1.5">
              <MapPinIcon className="text-brand size-4 self-center" aria-hidden="true" />{" "}
              {counts.places.toLocaleString("en")}{" "}
              <span className="text-white/90">{counts.places === 1 ? "place" : "places"}</span>
            </span>
            <span aria-hidden="true" className="h-3.5 w-px self-center bg-white/25" />
            <span className="flex items-baseline gap-1.5">
              <UsersIcon className="text-brand size-4 self-center" aria-hidden="true" />{" "}
              {counts.people.toLocaleString("en")}{" "}
              <span className="text-white/90">{counts.people === 1 ? "person" : "people"}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  </header>
);
