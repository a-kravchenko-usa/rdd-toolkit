import longText from "./long.md?raw";
import shortText from "./short.md?raw";

// The only two real Markdown files of the study. Every mock Markdown file in the world is assigned one of them (folders.ts), so there
// is no physical file per billboard: a billboard's NAME comes from the mock tree, its CONTENT from one of these two.
export type SampleKey = "short" | "long";

export const sampleKeys: readonly SampleKey[] = ["short", "long"];
export const sampleText: Readonly<Record<SampleKey, string>> = { short: shortText, long: longText };
