-- Apply with the schema owner before deploying Admin-only Related People link IDs.
-- Writer-only: the reader role and visitor views never receive this column.
BEGIN;
ALTER TABLE content.poi_people ADD COLUMN wikipedia_link_ids text[];
ALTER TABLE content.poi_people ADD CONSTRAINT poi_people_wikipedia_link_ids_nonempty
  CHECK (wikipedia_link_ids IS NULL OR cardinality(wikipedia_link_ids) > 0);
COMMIT;
