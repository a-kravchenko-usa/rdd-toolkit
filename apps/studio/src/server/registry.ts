/**
 * The owned-resources registry (FR-030): the one place where every resource of an instance, now and
 * in later Stories (file watchers, terminal sessions), registers how it is ended. Every ending path
 * (graceful, failure after start, rollback of a failed start) runs the same cleanup: the disposers
 * in reverse registration order, each at most once, each bounded by the shared deadline.
 */
export interface OwnedResource {
  readonly name: string;
  dispose(): void | Promise<void>;
}

export class OwnedResources {
  readonly #resources: Array<OwnedResource & { disposed: boolean }> = [];
  /** Names of resources whose disposal failed or ran past the deadline, in the order it happened. */
  readonly problems: string[] = [];

  /** Registers a resource. It is disposed when the registry is, in reverse order of registration. */
  own(name: string, dispose: () => void | Promise<void>): void {
    this.#resources.push({ name, dispose, disposed: false });
  }

  /** Whether a resource is registered and not yet disposed. */
  has(name: string): boolean {
    return this.#resources.some((r) => r.name === name && !r.disposed);
  }

  /**
   * Disposes every registered resource that was not disposed yet, last registered first. A disposer
   * that throws or does not finish within what is left of `limitMs` is recorded in `problems` and
   * the next one runs. Resources registered while disposing are disposed too.
   */
  async disposeAll(limitMs: number): Promise<void> {
    const deadline = Date.now() + limitMs;
    for (;;) {
      const next = [...this.#resources].reverse().find((r) => !r.disposed);
      if (next === undefined) return;
      next.disposed = true;
      await this.#bounded(next, deadline);
    }
  }

  async #bounded(resource: OwnedResource, deadline: number): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    try {
      const finished = Promise.resolve()
        .then(() => resource.dispose())
        .then(
          () => "done" as const,
          () => "failed" as const,
        );
      const expired = new Promise<"late">((resolve) => {
        timer = setTimeout(() => resolve("late"), Math.max(0, deadline - Date.now()));
      });
      const outcome = await Promise.race([finished, expired]);
      if (outcome !== "done") this.problems.push(`${resource.name}:${outcome}`);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }
}
