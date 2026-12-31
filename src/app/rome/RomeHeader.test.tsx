// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { RomeHeader } from "./RomeHeader";

it("says when the map shows example places", () => {
  render(<RomeHeader isExample />);
  expect(screen.getByText("Example places")).toBeTruthy();
});
