import type { PhrasingContent, RootContent } from "mdast";
import type { PublicStoryContent } from "@/server/storyWorkflow/storyContent";
import type { Poi } from "@/types/Poi";
import { personPath, poiPath } from "@/utils/poiLink";
import { createTextTree } from "./textTree";

/** Where a Story's mentions of other places lead: the city's published POIs and the Story's own. */
export type PoiLinks = { citySlug: string; poiId: string; pois: Poi[] };

// Evens out spaces and apostrophes only for matching; the length never changes, so offsets hold.
const normalize = (text: string) => text.replace(/\s/gu, " ").replace(/’/gu, "'");

const findName = (text: string, name: string, from: number) => {
  let start = text.indexOf(name, from);
  while (
    start >= 0 &&
    (/[\p{L}\p{N}_]/u.test(text[start - 1] ?? "") ||
      /[\p{L}\p{N}_]/u.test(text[start + name.length] ?? ""))
  )
    start = text.indexOf(name, start + 1);
  return start;
};

const findPoiNames = (content: PublicStoryContent, { citySlug, poiId, pois }: PoiLinks) => {
  const prose = normalize(
    [
      content.introduction,
      ...Object.values(content.topics).flatMap((insights) =>
        insights.map(({ description }) => description),
      ),
    ].join("\n"),
  );
  const names = pois.map((poi) => ({ poi, name: normalize(poi.name.trim()) }));
  return names.flatMap(({ poi, name }) => {
    // Longer names may start in lower case mid-sentence, as in "via del Corso".
    const spellings = [
      ...new Set([name, name.includes(" ") ? name[0].toLowerCase() + name.slice(1) : name]),
    ].filter((spelling) => spelling && findName(prose, spelling, 0) >= 0);
    if (!spellings.length) return [];
    // A name that is shared, or that begins another place's name, does not identify one place.
    const certain =
      poi.id !== poiId &&
      !names.some(
        (other) =>
          other.poi.id !== poi.id && (other.name === name || other.name.startsWith(`${name} `)),
      );
    return spellings.map((spelling) => ({
      key: `poi-${poi.id}`,
      name: spelling,
      // Uncertain names still match, as text, so that no shorter name inside them becomes a link.
      link: certain
        ? { url: poiPath(citySlug, poi), properties: { "data-poi-id": poi.id } }
        : undefined,
    }));
  });
};

export const useStoryText = (
  content: PublicStoryContent,
  history: PublicStoryContent["topics"]["history"],
  linkPeople: boolean,
  poiLinks?: PoiLinks,
) => {
  const linked = new Set<string>();
  const mentions = [
    ...content.relatedPeople
      .filter((person) => linkPeople && person.personId && person.name.trim())
      .map(({ personId, name, slug }) => ({
        key: `person-${personId}`,
        name: normalize(name),
        link: {
          url: slug ? personPath(slug) : `#person-${encodeURIComponent(personId!)}`,
          properties: { "data-person-id": personId! },
        },
      })),
    ...(poiLinks ? findPoiNames(content, poiLinks) : []),
  ].sort((left, right) => right.name.length - left.name.length);

  const transform = (node: RootContent): RootContent[] => {
    // Existing links, code, and HTML keep their original content and destination.
    if (node.type === "link" || node.type === "linkReference") return [node];
    if (node.type === "text") {
      const normalized = normalize(node.value);
      const parts: PhrasingContent[] = [];
      let cursor = 0;
      let searchFrom = 0;
      while (searchFrom < node.value.length) {
        const match = mentions
          .map((mention) => ({ ...mention, start: findName(normalized, mention.name, searchFrom) }))
          .filter(({ start }) => start >= 0)
          .sort((left, right) => left.start - right.start)[0];
        if (!match) break;
        const { start, link } = match;
        searchFrom = start + match.name.length;
        // Only the first mention in the Story becomes a link.
        if (!link || linked.has(match.key)) continue;
        if (start > cursor) parts.push({ type: "text", value: node.value.slice(cursor, start) });
        parts.push({
          type: "link",
          url: link.url,
          data: { hProperties: link.properties },
          children: [{ type: "text", value: node.value.slice(start, searchFrom) }],
        });
        linked.add(match.key);
        cursor = searchFrom;
      }
      if (cursor < node.value.length) parts.push({ type: "text", value: node.value.slice(cursor) });
      return parts;
    }
    if ("children" in node) {
      node.children = node.children.flatMap(transform) as typeof node.children;
      // Lift links out of bold phrases so their names use only the link styling.
      if (node.type === "strong") {
        return node.children.flatMap((child): PhrasingContent[] =>
          child.type === "link" || child.type === "linkReference"
            ? [child]
            : [{ ...node, children: [child] }],
        );
      }
    }
    return [node];
  };

  const prepare = (text: string, emphasis?: string[]) => {
    const tree = createTextTree(text, emphasis, content.textFormat);
    if (mentions.length) tree.children = tree.children.flatMap(transform);
    return { text, tree };
  };

  return {
    introduction: (content.textFormat === "markdown"
      ? [content.introduction]
      : content.introduction
          .split(/\r?\n\s*\r?\n/)
          .map((text) => text.trim())
          .filter(Boolean)
    ).map((text) => prepare(text, content.introductionEmphasis)),
    history: history.map(({ description, emphasis }) => prepare(description, emphasis)),
    design: content.topics.design.map(({ description, emphasis }) =>
      prepare(description, emphasis),
    ),
    art: content.topics.art.map(({ description, emphasis }) => prepare(description, emphasis)),
  };
};
