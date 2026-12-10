import "server-only";
import { getContentPool } from "@/server/content/database";
import { publicCatalog } from "@/server/publicCatalog";
import { createVisitorContent } from "./createVisitorContent";
import { createPostgresVisitorReads } from "./postgresReads";
import { createOnlineVisitorReads } from "./reads";

export const visitorContent = createVisitorContent({
  // Keys include the deployment, so redeploying resets the cache after changes made outside the API.
  online: createOnlineVisitorReads(
    () => createPostgresVisitorReads(getContentPool()),
    process.env.VERCEL_DEPLOYMENT_ID,
  ),
  local: publicCatalog,
});
