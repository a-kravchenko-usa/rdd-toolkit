import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentWindows, type DocumentPlaces, type DocumentView } from "../../src/windows/index.js";
import { documentVars, pastelIsometric } from "../../src/foundation/index.js";
import { Copy, Pin, WindowTile } from "../../src/workbench/index.js";

// Story v3.2/002, slice 4 (VC-07 in part; FR-006, FR-010; AC-010): a window of the Workbench is Studio's document window, and the world's windows can be drawn again where they stood.

const idle = (): void => undefined;
const view = { width: 1440, height: 900 };
const rect = { x: 324, y: 50, w: 552, h: 394 };

describe("a window that is told its place", () => {
  it.each(["light", "dark"] as const)("is the document window, frame, bar, controls and body, in %s", (scheme) => {
    const style = pastelIsometric.chrome[scheme].document;
    const vars = { ...documentVars(style), "--background": style.bodyBackground, "--foreground": style.bodyText } as React.CSSProperties;
    const studio = renderToStaticMarkup(
      <DocumentWindows documents={[{ key: 1, pinned: true, path: "a.md", canUnpin: true, onCopy: () => true, body: "BODY", rect }]} front={{ key: 0, serial: 0 }} view={view} narrow={false} style={style} vars={vars} scheme={scheme} z={() => 1060} raise={idle} onClose={idle} onUnpin={idle} />,
    );
    const own = renderToStaticMarkup(
      <WindowTile label="Document" title="a.md" controls={<><Pin style={style} disabled={false} onPress={idle} /><Copy style={style} onCopy={() => true} /></>} closeLabel="Close document" onClose={idle} rect={rect} onRectChange={idle} view={view} limits={{ minW: 200, minH: 100, margin: 8, top: 40 }} scheme={scheme} z={1060} className="world-document">
        BODY
      </WindowTile>,
    );
    const frame = (markup: string): string => /<aside [\s\S]*<\/aside>/.exec(markup)![0].replace(/ data-rdd-presentation="[^"]*"/, "");
    expect(frame(own)).toBe(frame(studio));
  });

  it("leaves the bar to its controls when it is given no title, and lets a body of parts scroll them", () => {
    const markup = renderToStaticMarkup(<WindowTile label="Knowledge" title="" rect={rect} onRectChange={idle} view={view} limits={{ minW: 200, minH: 100, margin: 8, top: 40 }} scheme="light" z={1} parts>x</WindowTile>);
    expect(markup).toContain('aria-label="Knowledge"');
    expect(markup).toContain('class="world-window-body" data-parts=""');
    expect(markup).not.toContain("Close");
  });

  it("says of the pin what the presentation says", () => {
    const style = pastelIsometric.chrome.light.document;
    expect(renderToStaticMarkup(<Pin style={style} disabled={false} onPress={idle} />)).toContain("Press to keep this one in a window of its own");
    expect(renderToStaticMarkup(<Pin style={style} disabled={false} title="Here" onPress={idle} />)).toContain('title="Here"');
  });
});

describe("the windows of the world, drawn again (contract addition)", () => {
  const documents: DocumentView[] = [{ key: 1, pinned: false, path: "a.md", canUnpin: false, body: "A" }, { key: 2, pinned: true, path: "b.md", canUnpin: true, body: "B" }];
  const draw = (memory?: DocumentPlaces): string => {
    const style = pastelIsometric.chrome.light.document;
    return renderToStaticMarkup(<DocumentWindows documents={documents} front={{ key: 2, serial: 4 }} view={view} narrow={false} style={style} vars={{}} scheme="light" z={() => 5} raise={idle} onClose={idle} onUnpin={idle} {...(memory === undefined ? {} : { memory })} />);
  };
  it("stand where the memory says, and at home without one", () => {
    const markup = draw({ pinned: { x: 700, y: 100, w: 600, h: 500 }, windows: { 1: { x: 40, y: 80, w: 500, h: 400 } }, front: 4 });
    expect(markup).toContain("left:700px;top:100px;width:600px;height:500px");
    expect(markup).toContain("left:40px;top:80px;width:500px;height:400px");
    expect(draw()).not.toContain("left:700px");
  });
});
