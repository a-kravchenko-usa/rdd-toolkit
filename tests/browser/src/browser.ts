import { chromium, webkit } from "playwright-core";
import type { Page } from "playwright-core";

// One real browser for the length of one callback, with what it did recorded: console errors, uncaught errors, violations of the
// page's content security policy and every address it requested. The engines are Playwright's own builds of Chromium and WebKit.

export const ENGINES = ["chromium", "webkit"] as const;
export type Engine = (typeof ENGINES)[number];

export interface Recording {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  /** Every request and WebSocket the page opened, as `scheme://host:port`. */
  readonly origins: Set<string>;
  /** The page's policy violations so far, as `directive blocked-uri`. */
  violations(): Promise<string[]>;
}

export interface PageOptions {
  readonly viewport: { readonly width: number; readonly height: number };
  /** The instant the page's `Date` answers, for the whole session. */
  readonly now: Date;
  readonly timeZone?: string;
}

/** The fixed instant and zone of the suite: an afternoon in midsummer, so the world is in one season and in full day. */
export const NOW = new Date("2026-06-21T14:00:00-05:00");
export const TIME_ZONE = "America/Chicago";

export async function withPage<T>(engine: Engine, options: PageOptions, run: (page: Page, recording: Recording) => Promise<T>): Promise<T> {
  const browser = await (engine === "chromium" ? chromium : webkit).launch();
  try {
    const context = await browser.newContext({ viewport: { ...options.viewport }, timezoneId: options.timeZone ?? TIME_ZONE, locale: "en-US", reducedMotion: "reduce", colorScheme: "light", deviceScaleFactor: 1 });
    const page = await context.newPage();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const origins = new Set<string>();
    const originOf = (address: string): string => {
      const url = new URL(address);
      return `${url.protocol}//${url.host}`;
    };
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => pageErrors.push(String(error)));
    page.on("request", (request) => void origins.add(originOf(request.url())));
    page.on("websocket", (socket) => void origins.add(originOf(socket.url())));
    await page.addInitScript(() => {
      const seen: string[] = [];
      Object.defineProperty(window, "__rddViolations", { value: seen });
      document.addEventListener("securitypolicyviolation", (event) => seen.push(`${event.effectiveDirective} ${event.blockedURI}`));
    });
    await page.clock.setFixedTime(options.now);
    return await run(page, {
      consoleErrors,
      pageErrors,
      origins,
      violations: () => page.evaluate(() => (window as unknown as { __rddViolations: string[] }).__rddViolations),
    });
  } finally {
    await browser.close();
  }
}
