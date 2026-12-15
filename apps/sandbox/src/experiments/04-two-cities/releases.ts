// What the release scenario of Story v2/011 needs to know of the two-cities mock: the versions' records, what the letter says about a version and
// what the search kite can find. PURE: it reads the mock tree (cities.ts) and the mock records (stages.ts).

import { sampleText } from "../03-world-layout/documents/samples.js";
import type { FolderNode } from "../03-world-layout/folders.js";
import type { Hit, ReleaseFacts, ReleaseRecord } from "../v2/011-version-release-and-archive/mock.js";
import { cities, cityOrder, nodeIn, type CityId } from "./cities.js";
import { isFinished, openBlockersOf, openIssuesOf, releaseDateOf, storyStagesOf, versionStateOf } from "./stages.js";

const VERSION = /^v\d+(\.\d+)*$/;

/** The versions of Ongoing as they stand now (a folder the case added that is not a version is not one). */
export function releaseRecords(): ReleaseRecord[] {
  return (nodeIn("ongoing", [])?.children ?? []).filter((child) => VERSION.test(child.name)).map(({ name }): ReleaseRecord => {
    const released = versionStateOf(name) === "released";
    return { name, status: released ? "Released" : "In Development", released: released ? releaseDateOf(name) : null };
  });
}

/** What the records hold about a version, for the release letter. A Story with no stage information is not completed. */
export function releaseFacts(name: string): ReleaseFacts {
  const stories = (nodeIn("ongoing", [name, "stories"])?.children ?? []).filter((story) => !story.name.startsWith("000-"));
  const unclosed = stories.filter((story) => {
    const stages = storyStagesOf(`@ongoing/${name}/stories/${story.name}`);
    return stages === undefined || !isFinished(stages);
  }).length;
  return { name, unclosed, blockers: openBlockersOf(name) ?? "unknown", issues: openIssuesOf(name) ?? "unknown", issuesPartial: false };
}

/** Every folder and document of both cities; `textOf` is what a document holds now. */
export function knowledgeIndex(textOf: (id: string, sample: keyof typeof sampleText) => string): Hit[] {
  const out: Hit[] = [];
  const walk = (city: CityId, node: FolderNode, level: string[]): void => {
    const path = (name: string): string => `knowledge/${city}/${[...level, name].join("/")}`;
    for (const child of node.children) {
      out.push({ path: path(child.name), kind: "folder", place: { city, level, name: child.name } });
      walk(city, child, [...level, child.name]);
    }
    for (const file of node.files) out.push({ path: path(file.name), kind: "document", place: { city, level, name: file.name }, text: textOf(file.id, file.sample) });
  };
  for (const city of cityOrder) walk(city, cities[city].root, []);
  return out;
}
