import type { Plugin } from "vite";

export declare const FIRST_PAINT_FILE: "assets/first-paint.js";
export declare function firstPaintSource(moduleCode: string): string;
export declare function firstPaint(): Plugin;
