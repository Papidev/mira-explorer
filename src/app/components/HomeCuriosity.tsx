import { Bird } from "@/app/components/ui/MiraLogo/Bird";

const points = [
  {
    title: "At home or on the street",
    summary: "Plan the trip, or explore as you walk.",
  },
  {
    title: "Small places, big stories",
    summary: "Every place has something worth knowing.",
  },
  {
    title: "The people behind each place",
    summary: "Who they were, and why they matter here.",
  },
  {
    title: "Short reads, sharper eyes",
    summary: "Spot what most visitors miss.",
  },
];

export const HomeCuriosity = () => (
  <section aria-labelledby="closer-look-title" className="border-brand border-b-2 py-10 sm:py-14">
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
      <div>
        <p className="text-accent text-xs/5 font-semibold tracking-[0.2em] uppercase">
          Follow your curiosity
        </p>
        <h2
          id="closer-look-title"
          className="mt-3 max-w-sm font-serif text-3xl tracking-tight sm:text-4xl"
        >
          Some places reveal themselves when you{" "}
          <span className="text-story-emphasis italic">look closer.</span>
        </h2>
      </div>
      <div className="bg-brand-soft text-ink-muted relative space-y-4 rounded-2xl p-6 text-base/7 sm:p-8 sm:text-lg/8">
        <div
          className="pointer-events-none absolute -top-10 right-3 -scale-x-100 text-7xl sm:right-6 sm:text-8xl"
          aria-hidden="true"
        >
          <Bird tone="light" />
        </div>
        <div className="mb-6 space-y-2">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pr-16">
            <p
              lang="it"
              className="text-ink font-serif text-6xl leading-none font-medium tracking-[-0.055em] sm:text-7xl"
            >
              mira
              <sup
                className="ml-1 align-super font-sans text-sm font-normal tracking-normal"
                aria-hidden="true"
              >
                1
              </sup>
            </p>
            <p className="border-brand text-ink max-w-36 translate-y-1 border-l-2 pl-4 text-sm/6 font-medium">
              Our name is an invitation.
            </p>
          </div>
          <p className="text-ink-subtle text-xs/5 tracking-wide">
            Italian · from <i lang="it">mirare</i> · literary
          </p>
          <p lang="it" className="text-accent font-serif text-lg/7 font-medium italic sm:text-xl/8">
            «Ammirare; contemplare con ammirazione.»
          </p>
        </div>
        <p>
          In several languages around the world, “mira” means look, observe. In Italian, something
          more poetic:{" "}
          <strong className="text-story-emphasis font-semibold">
            to admire, to contemplate with admiration.
          </strong>
        </p>
        <p>
          That is the spirit of Mira: finding something worth your attention in a place, a detail,
          or a person you had never heard of.
        </p>
      </div>
    </div>

    <ul className="text-ink-muted mt-8 grid gap-3 text-base/7 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
      {points.map(({ title, summary }) => (
        <li
          key={title}
          className="border-brand max-sm:border-l-2 max-sm:pl-3 sm:border-t-2 sm:pt-3"
        >
          <strong className="text-story-emphasis block font-semibold">{title}</strong>
          {summary}
        </li>
      ))}
    </ul>
  </section>
);
