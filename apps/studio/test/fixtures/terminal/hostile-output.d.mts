export interface DeclaredLink {
  readonly name: string;
  readonly uri: string;
  /** Whether the page may open it on a click: only `http` and `https`. */
  readonly opens: boolean;
}
export interface HostileCase {
  readonly name: string;
  readonly bytes: string;
}
export const DECLARED_LINKS: readonly DeclaredLink[];
export const IMITATIONS: readonly string[];
export const CASES: readonly HostileCase[];
