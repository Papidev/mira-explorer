import { createPostgresContent } from "./postgresContent";
import {
  catalogWriteSchema,
  categoryCatalogCreateSchema,
  categoryCatalogRenameSchema,
  categoryCatalogMoveSchema,
  categoryCatalogDeleteSchema,
  personUpdateSchema,
  poiCategoriesWriteSchema,
  storyWriteSchema,
  poiTypesWriteSchema,
  typeCategoryRuleWriteSchema,
} from "@mira/shared";
import { publishedCategorySchema, publishedPoiSummarySchema } from "@mira/shared";
import { adminPeopleIdsSchema, adminPeopleWikidataIdsSchema } from "@mira/shared";
import {
  authenticateContentRequest,
  contentErrorResponse,
  ContentHttpError,
  contentJson,
  parseContentInput,
  readContentBody,
  revalidateContentResponse,
} from "./http";
import { z } from "zod";

type Repository = ReturnType<typeof createPostgresContent>;
type Call = { request: Request; segments: string[]; repository: () => Repository };
type Operation = (call: Call) => Promise<unknown>;
type Route = { path: (segments: string[]) => boolean; GET?: Operation; PUT?: Operation };

const cityIn = (segments: string[]) =>
  parseContentInput(publishedPoiSummarySchema.shape.city, segments[1]);
const poiIn = (segments: string[]) => parseContentInput(z.uuid().toLowerCase(), segments[1]);
const personIn = (segments: string[]) => parseContentInput(z.string().min(1), segments[1]);
const categoryIn = (segments: string[]) =>
  parseContentInput(publishedCategorySchema.shape.id, segments[1]);

const body = async <T>(request: Request, schema: z.ZodType<T>) =>
  parseContentInput(schema, await readContentBody(request));

const sameIdentity = (route: string, body: string) => {
  if (route !== body)
    throw new ContentHttpError(400, "invalid", "Route and body identities must match.");
};

const baseline = <T>(result: T | undefined) => {
  if (!result)
    throw new ContentHttpError(404, "not-found", "The requested baseline does not exist.");
  return result;
};

const queryIds = <T>(
  request: Request,
  schema: z.ZodType<T>,
  name = "ids",
  optional: string[] = [],
) => {
  const parameters = new URL(request.url).searchParams;
  if (
    [...parameters.keys()].some((key) => key !== name && !optional.includes(key)) ||
    [...parameters.keys(), name].some((key) => parameters.getAll(key).length > 1) ||
    !parameters.has(name)
  )
    throw new ContentHttpError(400, "invalid", `Expected one ${name} query parameter.`);
  return parseContentInput(schema, parameters.get(name)!.split(","));
};

const storyIdsSchema = z
  .array(z.uuid())
  .min(1)
  .max(25)
  .refine((values) => new Set(values).size === values.length);

const is =
  (...pattern: (string | null)[]) =>
  (segments: string[]) =>
    segments.length === pattern.length &&
    pattern.every((part, index) => part === null || part === segments[index]);

// `null` matches any identity segment. Operations validate the route identity and body
// before calling `repository()`, so invalid requests never reach the database.
const routes: Route[] = [
  {
    path: is("catalogs", null),
    GET: async ({ segments, repository }) => {
      const id = cityIn(segments);
      return baseline(await repository().getCatalogBaseline(id));
    },
    PUT: async ({ request, segments, repository }) => {
      const city = cityIn(segments);
      const input = await body(request, catalogWriteSchema);
      sameIdentity(city, input.city);
      return { status: await repository().synchronizeCatalog(input) };
    },
  },
  {
    path: is("catalogs", null, "inventory"),
    GET: async ({ segments, repository }) => {
      const id = cityIn(segments);
      return repository().getAdminInventory(id);
    },
  },
  {
    path: is("catalogs", null, "stories"),
    GET: async ({ request, segments, repository }) => {
      const city = cityIn(segments);
      const ids = queryIds(request, storyIdsSchema, "ids", ["people"]);
      const people = new URL(request.url).searchParams.get("people");
      if (people !== null && people !== "omit")
        throw new ContentHttpError(400, "invalid", "Expected people=omit.");
      return { stories: await repository().getAdminStories(city, ids) };
    },
  },
  {
    path: is("catalogs", null, "types"),
    GET: async ({ segments, repository }) => {
      const id = cityIn(segments);
      return repository().getCityPoiTypes(id);
    },
  },
  {
    path: is("people"),
    GET: async ({ request, repository }) => {
      if (new URL(request.url).searchParams.has("wikidataIds")) {
        const ids = queryIds(request, adminPeopleWikidataIdsSchema, "wikidataIds");
        return { people: await repository().getAdminPeopleByWikidataIds(ids) };
      }
      const ids = queryIds(request, adminPeopleIdsSchema);
      return { people: await repository().getAdminPeople(ids) };
    },
  },
  {
    path: is("people", null),
    PUT: async ({ request, segments, repository }) => {
      const id = personIn(segments);
      const input = await body(request, personUpdateSchema);
      sameIdentity(id, input.person.id);
      return { status: await repository().savePerson(input) };
    },
  },
  {
    path: is("people", null, "baseline"),
    GET: async ({ segments, repository }) => {
      const id = personIn(segments);
      return baseline(await repository().getPersonBaseline(id));
    },
  },
  {
    path: is("pois", null, "story"),
    PUT: async ({ request, segments, repository }) => {
      const id = poiIn(segments);
      const input = await body(request, storyWriteSchema);
      sameIdentity(id, input.detail.id);
      return { status: await repository().saveStory(input) };
    },
  },
  {
    path: is("pois", null, "baseline"),
    GET: async ({ segments, repository }) => {
      const id = poiIn(segments);
      return baseline(await repository().getPoiBaseline(id));
    },
  },
  {
    path: is("pois", null, "categories"),
    PUT: async ({ request, segments, repository }) => {
      const id = poiIn(segments);
      const input = await body(request, poiCategoriesWriteSchema);
      sameIdentity(id, input.poiId);
      return repository().savePoiCategories(input);
    },
  },
  {
    path: is("pois", null, "categories-baseline"),
    GET: async ({ segments, repository }) => {
      const id = poiIn(segments);
      return baseline(await repository().getPoiCategoriesBaseline(id));
    },
  },
  {
    path: is("pois", null, "types"),
    GET: async ({ segments, repository }) => {
      const id = poiIn(segments);
      return baseline(await repository().getPoiTypes(id));
    },
    PUT: async ({ request, segments, repository }) => {
      const id = poiIn(segments);
      const input = await body(request, poiTypesWriteSchema);
      sameIdentity(id, input.poiId);
      return repository().savePoiTypes(input);
    },
  },
  {
    path: is("type-rules"),
    GET: async ({ repository }) => repository().getTypeCategoryRules(),
    PUT: async ({ request, repository }) => {
      const input = await body(request, typeCategoryRuleWriteSchema);
      return repository().saveTypeCategoryRule(input);
    },
  },
  {
    path: is("categories"),
    GET: async ({ repository }) => repository().getCategoryCatalog(),
    PUT: async ({ request, repository }) => {
      const input = await body(request, categoryCatalogCreateSchema);
      return repository().createCategory(input);
    },
  },
  {
    path: is("categories", null),
    PUT: async ({ request, segments, repository }) => {
      const input = await body(request, categoryCatalogRenameSchema.omit({ id: true }));
      const id = categoryIn(segments);
      return repository().renameCategory({ ...input, id });
    },
  },
  {
    path: is("categories", null, "move"),
    PUT: async ({ request, segments, repository }) => {
      const input = await body(request, categoryCatalogMoveSchema.omit({ id: true }));
      const id = categoryIn(segments);
      return repository().moveCategory({ ...input, id });
    },
  },
  {
    path: is("categories", null, "delete"),
    PUT: async ({ request, segments, repository }) => {
      const input = await body(request, categoryCatalogDeleteSchema.omit({ id: true }));
      const id = categoryIn(segments);
      return repository().deleteCategory({ ...input, id });
    },
  },
];

const respond = async (call: Call) => {
  const route = routes.find(({ path }) => path(call.segments));
  if (!route)
    throw new ContentHttpError(404, "not-found", "The requested content endpoint does not exist.");
  const operation = route[call.request.method as "GET" | "PUT"];
  if (!operation)
    return contentJson(
      { error: { code: "invalid", message: "This method is not supported." } },
      405,
      { Allow: (["GET", "PUT"] as const).filter((method) => route[method]).join(", ") },
    );
  return contentJson(await operation(call));
};

export const createContentHandler =
  (repository: () => Repository) =>
  async (request: Request, context: { params: Promise<{ segments: string[] }> }) => {
    let response: Response;
    try {
      authenticateContentRequest(request);
      response = await respond({ request, segments: (await context.params).segments, repository });
    } catch (error) {
      response = contentErrorResponse(error);
    }
    return revalidateContentResponse(request, response);
  };
