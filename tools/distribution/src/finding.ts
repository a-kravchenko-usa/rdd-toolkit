/** One thing a verification step found wrong. `path` is a package-relative path when the finding is about a file. */
export interface Finding {
  readonly code: string;
  readonly path?: string;
  readonly message: string;
}

/** Reads a repository-relative file; undefined when it does not exist or is not a regular file. */
export type SourceReader = (relativePath: string) => Buffer | undefined;

export function sortFindings(findings: readonly Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    for (const [x, y] of [
      [a.path ?? "", b.path ?? ""],
      [a.code, b.code],
      [a.message, b.message],
    ] as const) {
      if (x < y) return -1;
      if (x > y) return 1;
    }
    return 0;
  });
}
