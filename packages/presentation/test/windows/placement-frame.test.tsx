import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { cloudStyleOf, pastelIsometric, terminalStyleOf } from "../../src/foundation/index.js";
import { TerminalCloudFrame, cloudsTop, placeholderPlace, type Rect } from "../../src/windows/index.js";

// Story v3/009 (FR-008, FR-014; SC-004): the frame's three optional props. Static markup cannot press a key, so the wrap and the restore are checked in both engines by
// `tests/browser/test/smart-placement.test.ts`; here, what the props change at rest, and that leaving them out changes nothing.

const chrome = pastelIsometric.chrome.light;
const view = { width: 1440, height: 900 };
const box = placeholderPlace(view);
const idle = (): void => undefined;

const draw = (extra: Record<string, unknown> = {}): string => renderToStaticMarkup(
  <TerminalCloudFrame label="Demo terminal" heading={{ title: "Demo", where: "shell", word: "Running", dot: "running" }} index={0} initial="open" box={box} top={cloudsTop(box)} view={view}
    scheme="light" cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)} z={5} onRaise={idle} onClose={idle} {...extra}>
    {() => <pre>$ echo</pre>}
  </TerminalCloudFrame>,
);

describe("the frame's smart-placement props", () => {
  const at: Rect = { x: 58, y: 140, w: 660, h: 333 };

  it("draws exactly as before when none of them is given", () => {
    expect(draw({ placeWrapped: undefined, onWrappedChange: undefined, startAt: undefined })).toBe(draw());
  });

  it("starts the whole cloud at `startAt` instead of the step place under the placeholder, as if the consumer held that rectangle", () => {
    const started = draw({ startAt: at });
    expect(started).not.toBe(draw());
    expect(started).toBe(draw({ rect: at }));
  });

  it("does not ask for a place, report a shape or move anything until the cloud is wrapped", () => {
    const calls: string[] = [];
    const html = draw({ placeWrapped: () => { calls.push("asked"); return undefined; }, onWrappedChange: () => calls.push("shape") });
    expect(calls).toEqual([]);
    expect(html).toBe(draw());
  });
});
