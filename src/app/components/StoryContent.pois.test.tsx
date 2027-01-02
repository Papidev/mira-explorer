// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { Poi } from "@/types/Poi";
import { StoryContent } from "./StoryContent";

afterEach(cleanup);

const poi = (id: string, name: string): Poi => ({
  id,
  slug: `${id}-slug`,
  name,
  city: "Rome",
  coordinates: { lat: 41, lng: 12 },
});
const pois = [
  poi("pantheon", "Pantheon"),
  poi("colosseum", "Colosseum"),
  poi("corso", "Via del Corso"),
  poi("trevi", "Trevi"),
  poi("trevi-fountain", "Fontana di Trevi"),
  poi("ignazio", "Sant'Ignazio"),
  poi("giovanni", "San Giovanni"),
  poi("giovanni-oleo", "San Giovanni in Oleo"),
  poi("ercole-1", "Tempio di Ercole"),
  poi("ercole-2", "Tempio di Ercole"),
  poi("farnese", "Farnese"),
];

const renderStory = (
  introduction: string,
  textFormat?: "markdown",
  history: string[] = [],
  relatedPeople: { name: string; personId: string; slug: string }[] = [],
) => {
  const opened: string[] = [];
  render(
    <StoryContent
      content={{
        textFormat,
        introduction,
        topics: {
          history: history.map((description) => ({ description })),
          design: [],
          art: [],
        },
        relatedPeople,
      }}
      onOpenPerson={(id) => opened.push(`person ${id}`)}
      poiLinks={{ citySlug: "rome", poiId: "pantheon", pois }}
      onOpenPoi={(id) => opened.push(`place ${id}`)}
    />,
  );
  return opened;
};
const linkNames = () => screen.queryAllByRole("link").map((link) => link.textContent);

describe("Places mentioned in a Story", () => {
  it.each(["markdown", undefined] as const)(
    "links the first mention of each place in the introduction and Insights (%s)",
    async (textFormat) => {
      const user = userEvent.setup();
      const opened = renderStory("Near the Colosseum. The Colosseum is old.", textFormat, [
        "From the Colosseum, via del Corso leads to Sant’Ignazio.",
      ]);

      expect(linkNames()).toEqual(["Colosseum", "via del Corso", "Sant’Ignazio"]);
      expect(screen.getByRole("link", { name: "Colosseum" })).toHaveAttribute(
        "href",
        "/rome/colosseum-slug",
      );
      await user.click(screen.getByRole("link", { name: "Colosseum" }));
      screen.getByRole("link", { name: "via del Corso" }).focus();
      await user.keyboard("{Enter}");
      expect(opened).toEqual(["place colosseum", "place corso"]);
    },
  );

  it.each([
    ["the Story's own place", "The Pantheon is round."],
    ["parts of words", "The Colosseums and a preColosseum."],
    ["other letter cases", "A colosseum, the COLOSSEUM."],
    ["a name two places share", "The Tempio di Ercole is round."],
    ["a name that begins another place's name", "The basilica of San Giovanni in Laterano."],
    ["places without a published Story", "The Baths of Nowhere."],
  ])("leaves %s as text", (_, introduction) => {
    renderStory(introduction);
    expect(linkNames()).toEqual([]);
    expect(screen.getByText(introduction)).toBeInTheDocument();
  });

  it("links the longest name, even when it is mentioned again", () => {
    renderStory("The Fontana di Trevi. The Fontana di Trevi again.");
    expect(linkNames()).toEqual(["Fontana di Trevi"]);
  });

  it("keeps existing links, emphasis and Person links", async () => {
    const opened = renderStory(
      "[The Colosseum](https://example.com) and **the old Colosseum**, by Alessandro Farnese. Alessandro Farnese left.",
      "markdown",
      [],
      [{ name: "Alessandro Farnese", personId: "alessandro", slug: "alessandro" }],
    );
    // The last one is the Related People list.
    expect(linkNames()).toEqual([
      "The Colosseum",
      "Colosseum",
      "Alessandro Farnese",
      "Alessandro Farnese",
    ]);
    expect(screen.getByRole("link", { name: "The Colosseum" })).toHaveAttribute(
      "href",
      "https://example.com",
    );
    expect(screen.getByText("the old")).toHaveClass("text-story-emphasis");
    await userEvent.setup().click(screen.getAllByRole("link", { name: "Alessandro Farnese" })[0]);
    expect(opened).toEqual(["person alessandro"]);
  });
});
