-- Apply with the schema owner before deploying: Person pages and the sitemap read this column to
-- link People to Wikidata.
BEGIN;
GRANT SELECT (wikidata_id) ON content.people TO historical_explorer_reader;
COMMIT;
