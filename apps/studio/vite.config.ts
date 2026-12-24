import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { firstPaint } from "./first-paint.mjs";
import { nonDomEntityDecoder, styleModTransform } from "./page-libraries.mjs";
import { xtermStyleTransform } from "./xterm-styles.mjs";

// The page is built into `dist/page` with fixed file names, two scripts (the first picture's and the page's) and one stylesheet, no inline code,
// no preload helper and no remote URL: the server serves exactly these files (FR-021, FR-022).
export default defineConfig({
  root: fileURLToPath(new URL("./src/page", import.meta.url)),
  base: "/",
  // xterm.js runs under the unchanged content security policy through an asserted build-time transform (Story v2/004, PD-3).
  // The editor's style injector (style-mod) goes through the same adapter, and the Markdown parser's entity decoder resolves to its non-DOM export (Story v2/005, PD-2).
  plugins: [
    xtermStyleTransform(fileURLToPath(new URL("./src/page/terminal/style-sheets.ts", import.meta.url))),
    styleModTransform(fileURLToPath(new URL("./src/page/terminal/style-sheets.ts", import.meta.url))),
    nonDomEntityDecoder(),
    react(),
    // The theme before the first picture (Story v3.1/007, plan §5).
    firstPaint(),
  ],
  build: {
    outDir: fileURLToPath(new URL("./dist/page", import.meta.url)),
    emptyOutDir: true,
    target: "es2022",
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    sourcemap: false,
    rollupOptions: {
      output: {
        entryFileNames: "assets/studio.js",
        chunkFileNames: "assets/studio-[name].js",
        assetFileNames: (info) => (info.names.some((name) => name.endsWith(".css")) ? "assets/studio.css" : "assets/[name][extname]"),
        codeSplitting: false,
      },
    },
  },
});
