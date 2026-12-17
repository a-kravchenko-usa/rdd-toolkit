/* global process */
// Plain Node's view of an installed `@rdd-toolkit/presentation` (Story v3/005, Slice 9, F8-1; IT-R11, BC-12). This file is run by `node` itself, in
// a process of its own, from a directory whose `node_modules` holds the package, React and React DOM. It must stay plain JavaScript run with no
// loader, no hook, no test runner and no bundler: what it reports is what Node resolves and imports, as a consumer's server would.
//
// Usage: node node-probe.mjs '<JSON list of subpaths, such as "./foundation">'
// Prints one JSON object: whether the process had a DOM, the file each subpath resolves to, the names each exports, every read of a planted
// `document` or `window` while the entries were imported, the foundation's static markup, rendered with neither defined, and any error.
const subpaths = JSON.parse(process.argv[2] ?? "[]");
const report = { dom: typeof document !== "undefined" || typeof window !== "undefined", loaders: process.execArgv, resolved: {}, exports: {}, touched: [], markup: null, errors: [] };

/** Plants `document` and `window` as objects that record every property read, for the length of `run`. */
async function recordingAccess(run) {
  const trap = (name) => new Proxy({}, { get: (_target, key) => void report.touched.push(`${name}.${String(key)}`), has: (_target, key) => (report.touched.push(`${name}.${String(key)} (in)`), false) });
  globalThis.document = trap("document");
  globalThis.window = trap("window");
  try {
    await run();
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
}

const modules = {};
async function load(subpath) {
  const specifier = `@rdd-toolkit/presentation${subpath.slice(1)}`;
  try {
    report.resolved[subpath] = import.meta.resolve(specifier).replace(/^.*\/@rdd-toolkit\/presentation\//, "").replace(/^.*\/packages\/presentation\//, "");
    modules[subpath] = await import(specifier);
    report.exports[subpath] = Object.keys(modules[subpath]).sort();
  } catch (error) {
    report.errors.push(`${subpath}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
// The two entries that load CodeMirror are imported with no `document` and no `window` at all, as on a consumer's server: CodeMirror asks whether a document exists and uses one that
// does, so a planted one would be read. Every other entry is imported under the planted ones, and may read neither.
const WITH_LIBRARIES = new Set(["./preview", "./source"]);
for (const subpath of subpaths.filter((entry) => WITH_LIBRARIES.has(entry))) await load(subpath);
await recordingAccess(async () => {
  for (const subpath of subpaths.filter((entry) => !WITH_LIBRARIES.has(entry))) await load(subpath);
});

const f = modules["./foundation"];
if (f) {
  try {
    const { createElement: h, createRef } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    // Rendered with no `document` and no `window` at all: a read of either throws, and the render fails.
    {
      const view = { width: 1280, height: 800 };
      const chrome = f.pastelIsometric.chrome.light;
      const planet = f.cornerLayout.planetOf(f.approved.layout, view);
      const sky = f.skyAt(14, view, planet);
      const entries = [
        { kind: "folder", id: "a", name: "A folder with a long name", docs: 4, children: [{}], files: [] },
        { kind: "file", id: "b.md", name: "b.md" },
      ];
      const buildings = f.cornerLayout.place(entries, f.approved.layout, view, f.startOffset(entries.length, f.approved.layout));
      const ctx = { theme: "light", season: "summer", view, planet, params: f.approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings, gaps: [], selectedId: null, openFileId: null, surface: 1, sky };
      const none = () => undefined;
      report.markup = renderToStaticMarkup(
        h(
          f.Region,
          { layout: "viewport", className: "probe" },
          h("svg", null, h(f.WorldBoundary, null, h(f.Scene, { skin: f.pastelIsometric, ctx, interactive: true, objectOf: () => ({ kind: "construction-site", stages: undefined }), roleOf: () => "folder", onOpen: none, onHover: none }))),
          h(f.Breadcrumbs, { chrome, names: ["Ongoing", "v3"], onNavigate: none, disabled: false }),
          h(f.SeasonSwitch, { chrome, value: "summer", onChange: none }),
          h(
            f.FloatingWindow,
            { rect: { x: 10, y: 10, w: 400, h: 300 }, onRect: none, view, limits: f.approved.windows.documentLimits, z: 1, onRaise: none, frame: chrome.document, scheme: "light", label: "Document" },
            h(f.TitleBar, { style: chrome.document, title: "A document", closeLabel: "Close", onClose: none }),
          ),
          h(
            f.Cloud,
            { cloud: f.cloudStyleOf(chrome), term: f.terminalStyleOf(chrome), box: { x: 100, y: 100, w: 200, h: 100 }, rect: { x: 100, y: 100, w: 200, h: 100 }, onRect: none, phase: "idle", p: 0, view, limits: f.approved.windows.cloudLimits, scheme: "light", z: 1040, fadeTop: f.approved.cloud.fadeTop, fadeBottom: f.approved.cloud.fadeBottom, label: "Terminals", closeRef: createRef(), buttonRef: createRef(), onOpen: none, onClose: none, onRaise: none },
            null,
          ),
        ),
      );
    }
  } catch (error) {
    report.errors.push(`render: ${error instanceof Error ? error.message : String(error)}`);
  }
}

process.stdout.write(JSON.stringify(report));
