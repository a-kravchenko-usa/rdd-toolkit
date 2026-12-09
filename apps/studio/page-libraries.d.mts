import type { Plugin } from "vite";

export const EXPECTED_STYLE_MOD_ELEMENTS: number;
export function transformStyleModSource(code: string, adapterPath: string): string;
export function styleModTransform(adapterPath: string): Plugin;
export function nonDomEntityDecoder(): Plugin;
