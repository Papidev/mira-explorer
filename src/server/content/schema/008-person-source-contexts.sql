-- Apply with the schema owner before deploying Admin-only Person source contexts.
-- Writer-only: the reader role and visitor views never receive these columns.
BEGIN;
ALTER TABLE content.people ADD COLUMN source_context_wikidata_ids jsonb;
ALTER TABLE content.people ADD COLUMN wikipedia_pages jsonb;
ALTER TABLE content.people ADD CONSTRAINT people_source_context_wikidata_ids_array
  CHECK (source_context_wikidata_ids IS NULL OR jsonb_typeof(source_context_wikidata_ids) = 'array');
ALTER TABLE content.people ADD CONSTRAINT people_wikipedia_pages_array
  CHECK (wikipedia_pages IS NULL OR jsonb_typeof(wikipedia_pages) = 'array');
COMMIT;
