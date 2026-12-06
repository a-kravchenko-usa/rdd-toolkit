/**
 * How a failure should be treated by a presentation layer:
 * - `usage`: the request itself was malformed.
 * - `operational`: a valid request could not be fulfilled.
 */
export type FailureCategory = "operational" | "usage";

/** A categorized, user-presentable failure. Core never prints or exits; callers decide. */
export class RddFailure extends Error {
  readonly category: FailureCategory;

  constructor(category: FailureCategory, message: string) {
    super(message);
    this.name = "RddFailure";
    this.category = category;
  }
}

export function isRddFailure(value: unknown): value is RddFailure {
  return value instanceof RddFailure;
}
