// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CityTitle } from "./CityTitle";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
});

const navigate = (url: string) =>
  act(() => {
    window.history.pushState(null, "", url);
    window.dispatchEvent(new PopStateEvent("popstate"));
  });

it("leaves the h1 to an open place or Person", () => {
  window.history.replaceState(null, "", "/rome");
  render(
    <CityTitle citySlug="rome" detailsOpen={false} className="">
      Rome
    </CityTitle>,
  );
  expect(screen.getByRole("heading", { level: 1, name: "Rome" })).toBeInTheDocument();

  navigate("/rome/colosseum");
  expect(screen.queryByRole("heading", { name: "Rome" })).not.toBeInTheDocument();

  navigate("/rome?person=nero");
  expect(screen.queryByRole("heading", { name: "Rome" })).not.toBeInTheDocument();

  navigate("/rome");
  expect(screen.getByRole("heading", { level: 1, name: "Rome" })).toBeInTheDocument();
});
