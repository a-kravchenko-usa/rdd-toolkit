// The default id of an experiment, from the path of its `index.tsx` as the glob delivers it. A flat experiment (`experiments/<folder>/index.tsx`) is its folder's name; a Story's RDD
// Sandbox case, version-scoped (`experiments/<version>/<NNN>-<story-name>/index.tsx`), is `<version>/<NNN>-<story-name>`. A version folder is `v` and a number, with any number of
// dotted numbers (`v3`, `v2.1`, `v10.2.1`): a RDD version name is not always a bare integer. Anything else falls back to the file path, as before.
const ID = /experiments\/((?:v\d+(?:\.\d+)*\/)?[^/]+)\/index\.tsx$/;

export const defaultIdOf = (file: string): string => ID.exec(file)?.[1] ?? file;
