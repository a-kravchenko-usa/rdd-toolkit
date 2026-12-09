import type { Plugin } from "vite";

export const EXPECTED_STYLE_ELEMENTS: number;
export const EXPECTED_STYLE_ATTRIBUTES: number;
export function transformXtermSource(code: string, adapterPath: string): string;
export function xtermStyleTransform(adapterPath: string): Plugin;
