import { useState } from "react";
import { Combobox, ComboboxInput, ComboboxOption, ComboboxOptions, Label } from "@headlessui/react";
import { MagnifyingGlassIcon } from "@heroicons/react/20/solid";
import Fuse from "fuse.js";
import type { Poi } from "@/types/Poi";
import type { PoisStatus } from ".";

/** `floating` is the phone search bar over the map, like a map app's; `panel` sits in the filters. */
export const Search = ({
  pois,
  poisStatus,
  onSelect,
  variant = "panel",
}: {
  pois: Poi[];
  poisStatus: PoisStatus;
  onSelect: (poi: Poi) => void;
  variant?: "panel" | "floating";
}) => {
  const floating = variant === "floating";
  const [query, setQuery] = useState("");
  // Every word must match, in any order, with small typos and accents ignored; best matches first.
  const matches = new Fuse(pois, {
    keys: ["name"],
    useTokenSearch: true,
    tokenMatch: "all",
    ignoreDiacritics: true,
    ignoreLocation: true,
    // Tried on the Rome catalog: tolerates "fontna" for "Fontana" without "cafe" matching "Caseggiato".
    threshold: 0.2,
  })
    // One letter matches hundreds of places, and drawing them all makes typing lag.
    .search(query.trim(), { limit: 10 })
    .map(({ item }) => item);

  return (
    <Combobox
      as="div"
      value={null}
      onChange={(poi: Poi | null) => {
        if (poi) onSelect(poi);
        setQuery("");
      }}
      onClose={() => setQuery("")}
    >
      <Label className={floating ? "sr-only" : "text-ink block text-sm font-semibold"}>
        Search
      </Label>
      <div className={floating ? "relative" : "relative mt-2"}>
        <MagnifyingGlassIcon
          aria-hidden="true"
          className={`text-ink-subtle pointer-events-none absolute top-1/2 -translate-y-1/2 ${floating ? "left-3.5 size-4" : "left-3 size-4"}`}
        />
        <ComboboxInput
          autoComplete="off"
          placeholder={floating ? "Search places" : "Search by name"}
          displayValue={() => ""}
          onChange={(event) => setQuery(event.target.value)}
          className={`bg-surface text-ink outline-line-strong placeholder:text-ink-subtle focus:outline-accent block w-full text-base outline-1 -outline-offset-1 focus:outline-2 focus:-outline-offset-2 ${floating ? "min-h-10 rounded-full py-2 pr-3 pl-10 shadow-md" : "min-h-11 rounded-lg py-2.5 pr-3 pl-9 sm:text-sm md:min-h-9 md:py-2"}`}
        />
      </div>
      <ComboboxOptions
        anchor="bottom start"
        className="border-line bg-surface z-50 max-h-72 w-(--input-width) overflow-y-auto rounded-lg border p-1 shadow-lg [--anchor-gap:0.25rem] empty:invisible"
      >
        {query.trim() && !matches.length && (
          <p className="text-ink-subtle px-3 py-3 text-sm">
            {
              {
                loading: "Loading places…",
                failed: "Places could not be loaded.",
                ready: "No places match your search.",
              }[poisStatus]
            }
          </p>
        )}
        {matches.map((poi) => (
          <ComboboxOption
            key={poi.id}
            value={poi}
            className="group text-ink data-focus:bg-brand-soft cursor-pointer rounded-md px-3 py-2.5 select-none data-focus:outline-hidden"
          >
            <span className="block text-sm font-medium">{poi.name}</span>
            {poi.address && (
              <span className="text-ink-subtle mt-1 block text-xs">{poi.address}</span>
            )}
          </ComboboxOption>
        ))}
      </ComboboxOptions>
    </Combobox>
  );
};
