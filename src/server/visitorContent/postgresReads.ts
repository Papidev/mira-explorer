import type { Pool } from "pg";
import { z } from "zod";
import {
  publishedCityPreviewSchema,
  publishedPersonSchema,
  publishedPoiDetailSchema,
  publishedPoiSummarySchema,
} from "@mira/shared";
import { readUnchanged } from "@/server/content/unchangedRead";

/** What visitors read from the content database: a city's POIs, one Story, one Person. */
export const createPostgresVisitorReads = (pool: Pool) => ({
  // Visitor reads take names from content.pois so catalog renames apply without republishing Stories.
  getCityPreviews: async (city: string) => {
    const read = await readUnchanged(
      pool,
      `SELECT 'poi' AS kind, p.id::text AS key, p.response || jsonb_build_object(
        'slug', identity.slug,
        'wikidataId', identity.wikidata_id,
        'name', identity.name,
        'introduction', s.response #>> '{story,introduction,text}',
        'mainImage', (SELECT image FROM jsonb_array_elements(s.response->'gallery') image
          WHERE image->>'id' = s.response->>'mainImageId')
      ) AS value
      FROM content.visitor_pois p JOIN content.visitor_stories s ON s.id = p.id
      JOIN content.pois identity ON identity.id = p.id
      WHERE p.city = $1
      UNION ALL
      SELECT 'state', '', jsonb_build_object(
        'peopleCount', (SELECT count(DISTINCT person->>'personId')::integer
          FROM content.visitor_stories s
          CROSS JOIN LATERAL jsonb_array_elements(s.response #> '{story,relatedPeople}') person
          WHERE s.city = $1),
        'categoryDefinitions', COALESCE((SELECT jsonb_agg(response ORDER BY id)
          FROM content.visitor_categories), '[]'::jsonb),
        'removedPois', COALESCE((SELECT jsonb_agg(jsonb_build_object('id', id, 'wikidataId', wikidata_id) ORDER BY id)
          FROM content.pois WHERE city = $1 AND removed_at IS NOT NULL), '[]'::jsonb))`,
      [publishedPoiSummarySchema.shape.city.parse(city)],
    );
    return publishedCityPreviewSchema.parse({
      city,
      pois: read("poi"),
      ...(read("state")[0] as object),
    });
  },
  getStory: async (poiId: string) => {
    const {
      rows: [result],
    } = await pool.query(
      `SELECT p.response || jsonb_build_object('name', identity.name) AS response
       FROM content.visitor_stories p JOIN content.pois identity ON identity.id = p.id
       WHERE p.id = $1`,
      [z.uuid().parse(poiId)],
    );
    return result ? publishedPoiDetailSchema.parse(result.response) : undefined;
  },
  /** Slugs and Wikidata IDs of the People connected to a published POI. */
  getPeople: async () => {
    const { rows } = await pool.query(
      `SELECT identity.slug, identity.wikidata_id AS "wikidataId" FROM content.visitor_people p
       JOIN content.people identity ON identity.id = p.id ORDER BY identity.slug`,
    );
    return z.array(z.object({ slug: z.string(), wikidataId: z.string() })).parse(rows);
  },
  getPerson: async (personId: string, bySlug = false) => {
    const {
      rows: [result],
    } = await pool.query(
      `SELECT p.response || jsonb_strip_nulls(jsonb_build_object('slug', identity.slug, 'image', identity.image,
         'linkedPois', (SELECT jsonb_agg(poi || jsonb_build_object('name', identity.name) ORDER BY ord)
           FROM jsonb_array_elements(p.response->'linkedPois') WITH ORDINALITY l(poi, ord)
           JOIN content.pois identity ON identity.id = (poi->>'id')::uuid))) AS response
       FROM content.visitor_people p JOIN content.people identity ON identity.id = p.id
       WHERE p.id = ${bySlug ? "(SELECT id FROM content.people WHERE slug = $1)" : "$1"}`,
      [personId],
    );
    return result ? publishedPersonSchema.parse(result.response) : undefined;
  },
});
