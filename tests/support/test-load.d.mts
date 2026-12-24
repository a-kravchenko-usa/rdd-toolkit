import type { ViteUserConfig } from "vitest/config";

type TestOptions = NonNullable<ViteUserConfig["test"]>;

export declare function workerLimit(cores?: number): number;
export declare const TIMING_TESTS: Readonly<Record<string, readonly string[]>>;
export declare function testLoad(workspace: string, options?: Omit<TestOptions, "projects" | "maxWorkers"> & { maxWorkers?: number }): TestOptions;
