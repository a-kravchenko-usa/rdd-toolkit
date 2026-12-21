// Story v2.2/005, plan PD-7 and PD-8 (FR-004, FR-026): the file or bundle name of a launcher, made from the user's name. Letters and digits of any script, spaces, `-`, `_` and `.` are
// kept; every other character becomes `_`. It never starts with a dot and is at most 60 characters. The user's own name is kept in the record and inside the item, never as a file name.

export const FILE_NAME_LIMIT = 60;

/** The name reduced to what a file name may hold; empty when nothing of it remains. */
export function sanitized(name: string): string {
  const kept = name.replace(/[^\p{L}\p{M}\p{N} _.-]/gu, "_").replace(/^[. ]+/, "");
  const cut = [...kept].slice(0, FILE_NAME_LIMIT).join("").replace(/[. ]+$/, "");
  return /[\p{L}\p{N}]/u.test(cut) ? cut : "";
}

export const bundleName = (name: string): string => `${sanitized(name) || "RDD Studio"}.app`;

export const entryName = (name: string, id: string): string => `rdd-${sanitized(name) || id.slice(0, 8)}.desktop`;
