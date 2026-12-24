import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Outside Next.js's server bundle this package throws on import.
vi.mock("server-only", () => ({}));

const loadVisitorContent = async () => (await import("./index")).visitorContent;

describe("Visitor Content without a content database", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("CONTENT_DATABASE_URL", undefined);
    vi.stubEnv("CONTENT_DATABASE_READER_URL", undefined);
    vi.stubEnv("CONTENT_DATABASE_CA", undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("shows the example places and their Stories in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const visitorContent = await loadVisitorContent();
    const map = await visitorContent.map("rome");
    if (map.status !== "found") throw new Error("Expected a map.");
    expect(map.pois.map(({ id }) => id)).toContain("cloisters-of-bramante");
    expect(await visitorContent.story("rome", "cloisters-of-bramante")).toMatchObject({
      status: "found",
    });
  });

  it("stays unavailable in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const visitorContent = await loadVisitorContent();
    expect(await visitorContent.map("rome")).toEqual({ status: "unavailable" });
  });

  it("stays unavailable in development when the configured database fails", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("CONTENT_DATABASE_URL", "malformed");
    const visitorContent = await loadVisitorContent();
    expect(await visitorContent.map("rome")).toEqual({ status: "unavailable" });
  });
});
