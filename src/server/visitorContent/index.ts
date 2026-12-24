import "server-only";
import { getVisitorPool } from "@/server/content/database";
import { publicCatalog } from "@/server/publicCatalog";
import { createVisitorContent } from "./createVisitorContent";
import { createPostgresVisitorReads } from "./postgresReads";
import { createOnlineVisitorReads } from "./reads";

export const visitorContent = createVisitorContent({
  online:
    // A clone has no content database: development then shows the local public catalog alone.
    // A configured database that fails still leaves content unavailable.
    process.env.NODE_ENV === "development" &&
    !process.env.CONTENT_DATABASE_URL &&
    !process.env.CONTENT_DATABASE_READER_URL
      ? {
          getCity: async (city) => ({ city, pois: [], categoryDefinitions: [] }),
          getPeople: async () => [],
          getStory: async () => null,
          getPerson: async () => null,
          getPersonBySlug: async () => null,
        }
      : // Keys include the deployment, so redeploying resets the cache after changes made outside the API.
        createOnlineVisitorReads(
          () => createPostgresVisitorReads(getVisitorPool()),
          process.env.VERCEL_DEPLOYMENT_ID,
        ),
  local: publicCatalog,
});
