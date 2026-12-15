import { assertNoLeftovers } from "./process-leftovers.js";

// Vitest global setup: the returned function runs once, after every test file of the run. See `process-leftovers.ts`.
// Vitest only prints an error raised here and ends with the exit status of the tests, so a failure also sets the exit status itself.
export default function setup(): () => Promise<void> {
  const directory = process.cwd();
  const startedAt = Date.now();
  return async () => {
    try {
      await assertNoLeftovers({ directory, startedAt });
    } catch (error) {
      process.exitCode = 1;
      throw error;
    }
  };
}
