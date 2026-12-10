-- Apply with the schema owner before setting CONTENT_DATABASE_READER_URL. Lets visitor reads run
-- as historical_explorer_reader: they join these POI identity columns, never the rest of the table.
BEGIN;
GRANT SELECT (id, city, name, slug, wikidata_id, removed_at) ON content.pois TO historical_explorer_reader;
COMMIT;
