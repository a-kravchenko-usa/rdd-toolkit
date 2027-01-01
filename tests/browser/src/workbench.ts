import type { JSHandle, Page } from "playwright-core";

// Story v3.2/002: what the browser checks of the Workbench share.

export const WAIT = { timeout: 30_000 };
export const HUB = "knowledge/ongoing/v1/stories/001-sample-story/001-sample-story.md";
/** A Story hub with these stage states, in the order of the stages. */
export const storyHub = (name: string, stages: readonly string[]): string =>
  [
    `# ${name}`, "", "- **Name:** Sample story", "- **Version:** v1", "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|",
    ...["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"].map((stage, at) => `| ${stage} | ${stages[at] ?? "Not Started"} | |`), "",
  ].join("\n");

export async function toWorkbench(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Workbench view" }).click();
  await page.locator(".workbench").waitFor(WAIT);
}
export async function toWorld(page: Page): Promise<void> {
  await page.getByRole("button", { name: "World view" }).click();
  await page.locator(".world-page").waitFor(WAIT);
}

/** Opens a place of the world by its entry in the list for the keyboard. */
export async function enter(page: Page, name: RegExp): Promise<void> {
  const entry = page.locator("button.world-level", { hasText: name }).first();
  await entry.waitFor({ state: "attached", ...WAIT });
  await entry.focus();
  await page.keyboard.press("Enter");
}

export interface Sent {
  readonly type?: string;
  readonly session?: string;
}
/** What the page tells the server in words, from now on. */
export function watchSent(page: Page): Sent[] {
  const sent: Sent[] = [];
  page.on("websocket", (socket) =>
    socket.on("framesent", (frame) => {
      if (typeof frame.payload !== "string") return;
      try {
        sent.push(JSON.parse(frame.payload) as Sent);
      } catch {
        // not one of Studio's
      }
    }),
  );
  return sent;
}

/** A DataTransfer that carries one File, as a drag from the Finder makes it. */
export const fileTransfer = (page: Page, bytes: readonly number[], name: string, type: string): Promise<JSHandle> =>
  page.evaluateHandle(
    ([data, fileName, mime]) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([new Uint8Array(data as number[])], fileName as string, { type: mime as string }));
      return transfer;
    },
    [[...bytes], name, type] as const,
  );

/** Every pair of these parts that touch, and every one that leaves the window. */
export const overlaps = (page: Page, selector: string): Promise<string[]> =>
  page.evaluate((selector) => {
    const parts = [...document.querySelectorAll(selector)].map((element) => ({ name: element.getAttribute("aria-label") ?? element.className.toString(), box: element.getBoundingClientRect() }));
    return parts.flatMap(({ name, box }, at) => [
      ...(box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight ? [`${name} leaves the window`] : []),
      ...parts.slice(at + 1).filter(({ box: other }) => box.left < other.right && other.left < box.right && box.top < other.bottom && other.top < box.bottom).map((other) => `${name} touches ${other.name}`),
    ]);
  }, selector);
