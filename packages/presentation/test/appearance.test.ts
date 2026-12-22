import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { environmentAt, referenceValues, type Environment } from "../src/appearance/index.js";

// Story v3/005, Slice 4 (FR-022, FR-023, FR-028; AC-020, AC-021, AC-025; NFR-005): the environment rules, held to the values captured
// from Studio's code before they moved here, and the compiled function held to running on its own.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

type Row = [string, string, string, number, number, number, string, number, number, number];
const golden = JSON.parse(readFileSync(path.join(root, "test", "fixtures", "golden", "golden-environment.json"), "utf8")) as { environments: { timeZone: string; rows: Row[] }[] };

const zone = process.env["TZ"];
afterEach(() => {
  if (zone === undefined) delete process.env["TZ"];
  else process.env["TZ"] = zone;
});

const contractOf = ({ seasonFrom, seasonTo, seasonProgress, daylight, twilight, ui }: Environment): Environment => ({ seasonFrom, seasonTo, seasonProgress, daylight, twilight, ui });

// The values were captured on arm64. Other CPUs round the last digit of the same formulas differently, so numbers match within 1e-12.
const same = (value: unknown, expected: unknown): boolean => (typeof value === "number" ? Math.abs(value - (expected as number)) <= 1e-12 : value === expected);

describe("environmentAt against the values of Studio's unmodified code (5a4aeb0)", () => {
  it.each(golden.environments.map(({ timeZone, rows }) => [timeZone, rows] as const))("equals them at every captured instant in %s", (timeZone, rows) => {
    process.env["TZ"] = timeZone;
    expect(rows.length).toBeGreaterThan(2700);
    const different: unknown[] = [];
    for (const [instant, seasonFrom, seasonTo, seasonProgress, daylight, twilight, theme, hour, sunrise, sunset] of rows) {
      const e = environmentAt(new Date(instant));
      const actual = [e.seasonFrom, e.seasonTo, e.seasonProgress, e.daylight, e.twilight, e.ui === "day" ? "light" : "dark", e.sun.hour, e.sun.rise, e.sun.set];
      const expected = [seasonFrom, seasonTo, seasonProgress, daylight, twilight, theme, hour, sunrise, sunset];
      if (actual.some((value, index) => !same(value, expected[index]))) different.push({ instant, actual, expected });
    }
    expect(different.slice(0, 5)).toEqual([]);
    expect(different).toHaveLength(0);
  });

  it("covers both themes, all four seasons and crossfading instants", () => {
    const rows = golden.environments.flatMap((e) => e.rows);
    expect(new Set(rows.map((row) => row[6]))).toEqual(new Set(["light", "dark"]));
    expect(new Set(rows.flatMap((row) => [row[1], row[2]]))).toEqual(new Set(["winter", "spring", "summer", "autumn"]));
    expect(rows.filter((row) => row[1] !== row[2]).length).toBeGreaterThan(500);
  });
});

describe("environmentAt's own rules", () => {
  it.each([
    [0, "winter"], [1, "winter"], [3, "spring"], [6, "summer"], [9, "autumn"],
  ] as const)("is settled in the middle of month %i: %s", (month, season) => {
    expect(environmentAt(new Date(2026, month, 15, 12))).toMatchObject({ seasonFrom: season, seasonTo: season, seasonProgress: 0 });
  });

  it("begins a crossfade three days before the first of a season, is halfway at its midnight and is over three days after", () => {
    process.env["TZ"] = "UTC";
    expect(environmentAt(new Date(Date.UTC(2026, 5, 1) - 3 * 864e5 - 1))).toMatchObject({ seasonFrom: "spring", seasonTo: "spring" });
    expect(environmentAt(new Date(Date.UTC(2026, 5, 1) - 3 * 864e5))).toMatchObject({ seasonFrom: "spring", seasonTo: "summer", seasonProgress: 0 });
    expect(environmentAt(new Date(Date.UTC(2026, 5, 1)))).toMatchObject({ seasonFrom: "spring", seasonTo: "summer", seasonProgress: 0.5 });
    expect(environmentAt(new Date(Date.UTC(2026, 5, 1) + 3 * 864e5))).toMatchObject({ seasonFrom: "summer", seasonTo: "summer", seasonProgress: 0 });
  });

  it("answers day exactly while daylight is at least one half", () => {
    for (let minute = 0; minute < 1440; minute++) {
      const e = environmentAt(new Date(2026, 2, 20, 0, minute));
      expect(e.ui).toBe(e.daylight >= 0.5 ? "day" : "night");
    }
  });

  it("gives the same curves for an hour and a length of day passed in (outside the contract)", () => {
    const now = new Date(2026, 5, 21, 7, 30);
    const own = environmentAt(now);
    const passed = environmentAt(new Date(0), { rise: own.sun.rise, set: own.sun.set, hour: own.sun.hour });
    expect([passed.daylight, passed.twilight, passed.sun]).toEqual([own.daylight, own.twilight, own.sun]);
  });
});

describe("referenceValues", () => {
  it("cover both zones", () => {
    expect([...new Set(referenceValues.map((value) => value.timeZone))]).toEqual(["America/Chicago", "UTC"]);
  });

  it.each(["America/Chicago", "UTC"])("are what environmentAt answers in %s", (timeZone) => {
    process.env["TZ"] = timeZone;
    const rows = referenceValues.filter((value) => value.timeZone === timeZone);
    expect(rows.length).toBeGreaterThan(60);
    for (const { instant, environment } of rows) expect(contractOf(environmentAt(new Date(instant))), instant).toEqual(environment);
  });

  it.each(["America/Chicago", "UTC"])("hold each season boundary from three days before to three days after, in %s", (timeZone) => {
    process.env["TZ"] = timeZone;
    const instants = new Set(referenceValues.filter((value) => value.timeZone === timeZone).map((value) => new Date(value.instant).getTime()));
    for (const month of [2, 5, 8, 11]) for (let offset = -3; offset <= 3; offset++) expect(instants.has(new Date(2026, month, 1 + offset).getTime()), `${String(month)} ${String(offset)}`).toBe(true);
  });

  it("carry an offset in every instant, both sides of Chicago's clock change, and no field outside the contract", () => {
    for (const { instant, environment } of referenceValues) {
      expect(instant).toMatch(/^2026-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/);
      expect(Object.keys(environment)).toEqual(["seasonFrom", "seasonTo", "seasonProgress", "daylight", "twilight", "ui"]);
    }
    const chicago = new Set(referenceValues.filter((value) => value.timeZone === "America/Chicago").map((value) => value.instant.slice(-6)));
    expect(chicago).toEqual(new Set(["-05:00", "-06:00"]));
  });

  it("hold both sides of a change of ui and a twilight at its peak", () => {
    expect(new Set(referenceValues.map((value) => value.environment.ui))).toEqual(new Set(["day", "night"]));
    expect(referenceValues.filter((value) => value.environment.twilight > 0.999).length).toBeGreaterThan(10);
  });
});

describe("the compiled environmentAt (dist)", () => {
  const compiled = async (): Promise<typeof environmentAt> => ((await import(pathToFileURL(path.join(root, "dist", "appearance", "index.js")).href)) as { environmentAt: typeof environmentAt }).environmentAt;

  it("runs from its own source text alone, and answers as the module does", async () => {
    const standalone = new Function(`return ${(await compiled()).toString()}`)() as typeof environmentAt;
    for (const { instant } of referenceValues) expect(standalone(new Date(instant))).toEqual(environmentAt(new Date(instant)));
  });

  it("is at most 2,048 bytes of source text (NFR-005)", async () => {
    expect(Buffer.byteLength((await compiled()).toString(), "utf8")).toBeLessThanOrEqual(2048);
  });
});
