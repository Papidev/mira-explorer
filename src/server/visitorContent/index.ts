import "server-only";
import { getVisitorPool } from "@/server/content/database";
import { publicCatalog } from "@/server/publicCatalog";
import { createExampleContent } from "./createExampleContent";
import { createVisitorContent } from "./createVisitorContent";
import { createPostgresVisitorReads } from "./postgresReads";
import { createOnlineVisitorReads } from "./reads";

// A clone has no content database: development then shows the repository's example places.
// A configured database that fails still leaves content unavailable.
export const visitorContent =
  process.env.NODE_ENV === "development" &&
  !process.env.CONTENT_DATABASE_URL &&
  !process.env.CONTENT_DATABASE_READER_URL
    ? createExampleContent(publicCatalog)
    : createVisitorContent(
        // Keys include the deployment, so redeploying resets the cache after changes made outside the API.
        createOnlineVisitorReads(
          () => createPostgresVisitorReads(getVisitorPool()),
          process.env.VERCEL_DEPLOYMENT_ID,
        ),
      );
