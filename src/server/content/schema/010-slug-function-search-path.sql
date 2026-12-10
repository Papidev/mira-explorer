-- Apply with the schema owner. Pins the slug trigger function's search_path; it already
-- schema-qualifies every table, so behaviour is unchanged.
BEGIN;
ALTER FUNCTION content.assign_public_slug() SET search_path = '';
COMMIT;
