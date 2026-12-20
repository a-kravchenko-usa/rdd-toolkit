import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "playwright-core";
import { buildFixturePage, type FixturePage } from "./fixture-page.js";
import { serveDirectory, type StaticServer } from "./static-server.js";

// The Sandbox's consumer case for Story v3/005 (`apps/sandbox/src/experiments/v2.1/005-shared-presentation/`), built from its own sources with the Toolkit's page builder and served under the
// strict policy of `serveDirectory`. The case is a website's page: it draws the world, a window with Preview and Source, and logs every call its handlers receive in an ordered list,
// which is how a test reads what a consumer is told. Scenarios SC-001, SC-003, SC-004, SC-005 and SC-006 run against it.

const mount = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "apps", "sandbox", "src", "experiments", "v2.1", "005-shared-presentation", "consumer", "mount.tsx");

export interface ConsumerCase {
  readonly origin: string;
  close(): Promise<void>;
}

export async function startConsumerCase(): Promise<ConsumerCase & { readonly fixture: FixturePage; readonly server: StaticServer }> {
  const fixture = await buildFixturePage(`import ${JSON.stringify(mount)};`);
  const server = await serveDirectory(fixture.directory);
  return {
    fixture,
    server,
    origin: server.origin,
    close: async () => {
      await server.close();
      fixture.remove();
    },
  };
}

/** The handler calls the case has logged so far, in order. */
export const logOf = (page: Page): Promise<string[]> => page.evaluate(`[...document.querySelectorAll(".cc-log li")].map((item) => item.textContent)`) as Promise<string[]>;

/** The calls logged after the first `from` ones. */
export const logSince = async (page: Page, from: number): Promise<string[]> => (await logOf(page)).slice(from);

/** The time a logged transition carries (`@<ms>`), in milliseconds. */
export const stampOf = (line: string): number => Number(/@(\d+)$/.exec(line)?.[1] ?? Number.NaN);

/** The log's last report of the world's rest says it is at rest. */
export const atRest = async (page: Page, timeout = 10_000): Promise<void> => {
  const deadline = Date.now() + timeout;
  for (;;) {
    const last = (await logOf(page)).filter((line) => line.startsWith("rest ")).at(-1);
    if (last === "rest true") return;
    if (Date.now() > deadline) throw new Error(`the world did not come to rest (last report: ${String(last)})`);
    await page.waitForTimeout(50);
  }
};

/**
 * A touch drag of the carousel by `dy` pixels, as pointer events with `pointerType: "touch"`, the same in Chromium and WebKit (plan R-12: the engines' own touch input is not used). A synthesized
 * pointer is not one the engine knows, so it cannot be captured: capturing is what the world asks for, and the one part of a real touch that this stand-in cannot give.
 */
export const touchDrag = (page: Page, dy: number): Promise<unknown> =>
  page.evaluate(
    async (distance) => {
      const svg = document.querySelector("#region .rdd-world svg") as SVGElement;
      const box = svg.getBoundingClientRect();
      const capture = svg.setPointerCapture.bind(svg);
      svg.setPointerCapture = (id: number): void => {
        if (id !== 7) capture(id);
      };
      const fire = (type: string, y: number): boolean => svg.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "touch", isPrimary: true, clientX: box.left + 400, clientY: y, buttons: type === "pointerup" ? 0 : 1 }));
      fire("pointerdown", box.top + 400);
      for (let step = 1; step <= 8; step += 1) {
        fire("pointermove", box.top + 400 + (distance * step) / 8);
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
      fire("pointerup", box.top + 400 + distance);
    },
    dy,
  );
