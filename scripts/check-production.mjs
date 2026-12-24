import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const baseUrl = process.argv[2] ?? "http://127.0.0.1:3000";
const databaseConfigured = Boolean(
  process.env.CONTENT_DATABASE_URL && process.env.CONTENT_DATABASE_CA,
);

const versionResponse = await fetch(`${baseUrl}/api/version`);
assert.equal(versionResponse.status, 200);
const release = await versionResponse.json();
assert.equal(
  release.version,
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url))).version,
);
assert.ok(release.commit === null || /^[a-f0-9]{40}$/.test(release.commit));

for (const route of ["/", "/rome"]) {
  const response = await fetch(`${baseUrl}${route}`);
  assert.equal(response.status, 200, `${route} must be available`);
  if (route === "/rome" && !databaseConfigured)
    assert.match(await response.text(), /Places are temporarily unavailable/);
}
for (const route of ["/admin", "/api/admin/ai-progress/00000000-0000-4000-8000-000000000000"]) {
  assert.equal((await fetch(`${baseUrl}${route}`)).status, 404, `${route} must be disabled`);
}

// CI deliberately has no database credentials: content must then be unavailable, never replaced.
const unknownId = "00000000-0000-4000-8000-000000000000";
let poiId = unknownId;
if (databaseConfigured) {
  const { previews } = await (await fetch(`${baseUrl}/api/pois/rome/previews`)).json();
  [poiId] = Object.keys(previews ?? {});
  assert.ok(poiId, "The database must contain published POIs");
}
const storyResponse = await fetch(`${baseUrl}/api/pois/rome/${poiId}/dialog-content`);
assert.equal(storyResponse.headers.get("cache-control"), "no-store");
assert.equal(storyResponse.status, databaseConfigured ? 200 : 503);
const story = await storyResponse.json();
if (databaseConfigured) {
  assert.equal(story.detail.city, "rome");
  assert.equal(story.storyContent.textFormat, "markdown");
  assert.equal(typeof story.storyContent.introduction, "string");
} else assert.deepEqual(story, { storyContent: null });

if (!databaseConfigured || story.storyContent.relatedPeople.length > 0) {
  const personId = databaseConfigured ? story.storyContent.relatedPeople[0].personId : unknownId;
  const personResponse = await fetch(
    `${baseUrl}/api/people/${encodeURIComponent(personId)}?${new URLSearchParams({ city: "rome", poiId })}`,
  );
  assert.equal(personResponse.status, databaseConfigured ? 200 : 503);
  assert.equal(personResponse.headers.get("cache-control"), "no-store");
  const person = await personResponse.json();
  if (databaseConfigured) {
    assert.equal(person.person.id, personId);
    assert.equal(person.person.textFormat, "markdown");
    assert.equal(person.detail.id, personId);
  } else assert.deepEqual(person, { person: null });
}

const unknownStory = await fetch(`${baseUrl}/api/pois/rome/unknown/dialog-content`);
assert.deepEqual(await unknownStory.json(), { storyContent: null });
const pathPerson = await fetch(`${baseUrl}/api/people/%2e%2e%2fpeople%2fpope-nicholas-v`);
assert.equal(pathPerson.status, databaseConfigured ? 404 : 503);
assert.equal((await pathPerson.json()).person, null);

console.log("Production map, public content, and admin isolation checks passed.");
