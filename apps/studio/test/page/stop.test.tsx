import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
import { StopController } from "../../src/page/stop/controller.js";
import { parseStopReply } from "../../src/page/stop/protocol.js";
import { StopDialog, StopKey, type StopPart } from "../../src/page/stop/StopControl.js";

// Story v2.2/005, slice 2 (FR-021, FR-022; AC-019, AC-020, AC-031): the page's Stop control: two presses, the answer to an abandoned question ignored, and what the confirmation says.
// The focus and the keys are checked in real browsers (tests/browser).

const kit = (): { controller: StopController; sent: string[] } => {
  const sent: string[] = [];
  const controller = new StopController({ send: (text) => (sent.push(text), true), changed: () => undefined });
  return { controller, sent };
};
const ticket = (n: number): string => String(n).repeat(32);
const summary = (n: number, counts: { terminals: number; agents: number; busy: number }): unknown => ({ type: "studio-stop-summary", ...counts, ticket: ticket(n) });
const none = { terminals: 0, agents: 0, busy: 0 };
const some = { terminals: 3, agents: 1, busy: 1 };

const part = (controller: StopController): StopPart => ({ model: controller.model, controller });
const dialog = (controller: StopController): string => renderToStaticMarkup(<StopDialog part={part(controller)} style={pastelIsometric.chrome.light.document} vars={{}} />);

describe("the controller", () => {
  it("offers nothing and sends nothing until the page holds the capability", () => {
    const { controller, sent } = kit();
    controller.open();
    expect(sent).toEqual([]);
    expect(renderToStaticMarkup(<StopKey part={part(controller)} />)).toBe("");
    controller.setLive(true);
    const key = renderToStaticMarkup(<StopKey part={part(controller)} />);
    expect(key).toContain('class="stop-key"');
    expect(key).toContain(">Stop Studio<");
    expect(key).toContain('aria-haspopup="dialog"');
  });

  it("asks first and confirms second, and a second press of either sends nothing more", () => {
    const { controller, sent } = kit();
    controller.setLive(true);
    controller.open();
    controller.open();
    controller.confirm();
    expect(sent).toEqual(['{"type":"studio-stop-ask"}']);
    controller.receive(summary(1, some));
    expect(controller.model).toMatchObject({ phase: "confirming", changed: false, sent: false });
    controller.confirm();
    controller.confirm();
    controller.cancel();
    expect(sent.slice(1)).toEqual([JSON.stringify({ type: "studio-stop", ticket: ticket(1) })]);
    controller.receive({ type: "studio-stop-accepted" });
    expect(controller.model).toEqual({ phase: "stopping" });
    expect(dialog(controller)).toBe("");
  });

  it("says that the terminals changed when the confirmation is answered with new counts, and waits for another press", () => {
    const { controller, sent } = kit();
    controller.setLive(true);
    controller.open();
    controller.receive(summary(1, some));
    controller.confirm();
    controller.receive(summary(2, some));
    expect(controller.model).toMatchObject({ phase: "confirming", changed: true, sent: false, ticket: ticket(2) });
    expect(sent).toHaveLength(2);
    expect(dialog(controller)).toContain("The running terminals changed while this was open.");
  });

  it("drops the answer to a question that was put away, and takes the answer to the new one", () => {
    const { controller } = kit();
    controller.setLive(true);
    controller.open();
    controller.cancel();
    controller.open();
    controller.receive(summary(1, some));
    expect(controller.model).toEqual({ phase: "asking" });
    controller.receive(summary(2, none));
    expect(controller.model).toMatchObject({ phase: "confirming", ticket: ticket(2), changed: false });
  });

  it("puts the question away when the channel is lost or the instance stopped", () => {
    const { controller } = kit();
    controller.setLive(true);
    controller.open();
    controller.receive(summary(1, some));
    controller.setLive(false);
    expect(controller.model).toEqual({ phase: "idle" });
  });

  it("takes nothing from a reply that is not one of its two shapes", () => {
    for (const reply of [null, 1, { type: "studio-stop-summary", terminals: -1, agents: 0, busy: 0, ticket: "x" }, { type: "studio-stop-summary", terminals: 1, agents: 0, busy: 0 }, { type: "other" }]) expect(parseStopReply(reply)).toBeUndefined();
  });
});

describe("the confirmation (FR-022, AC-020)", () => {
  const opened = (counts: typeof some): string => {
    const { controller } = kit();
    controller.setLive(true);
    controller.open();
    controller.receive(summary(1, counts));
    return dialog(controller);
  };

  it("is a named modal alert that says what will end, with the note about programs started outside a terminal and a destructive button that names the number", () => {
    const markup = opened(some);
    expect(markup).toContain('role="alertdialog" aria-modal="true" aria-label="Stop Studio"');
    expect(markup).toContain("<b>3 terminals are running</b> and will end with Studio.");
    expect(markup).toContain("<li>1 of them runs an agent that a command started.</li>");
    expect(markup).toContain("<li>1 shell is busy, not idle.</li>");
    expect(markup).toContain("Programs a terminal started outside itself may keep running.");
    expect(markup).toContain('data-kind="danger" aria-disabled="false">End 3 terminals and stop Studio</button>');
    expect(markup).toContain(">Cancel</button>");
  });

  it("says that all are idle when there is nothing else to say", () => {
    expect(opened({ terminals: 1, agents: 0, busy: 0 })).toContain("<li>All of them are idle.</li>");
  });

  it("with no terminal is a plain confirmation", () => {
    const markup = opened(none);
    expect(markup).toContain("Nothing is running in Studio.");
    expect(markup).not.toContain("<li>");
    expect(markup).toContain('data-kind="primary" aria-disabled="false">Stop Studio</button>');
  });
});

describe("how the confirmation says to come back (Issue Q-065)", () => {
  const confirming = (): StopController => {
    const { controller } = kit();
    controller.setLive(true);
    controller.open();
    controller.receive(summary(1, none));
    return controller;
  };
  const words = (launcher?: boolean): string => renderToStaticMarkup(<StopDialog part={part(confirming())} style={pastelIsometric.chrome.light.document} vars={{}} {...(launcher === undefined ? {} : { launcher })} />);

  it("names the launcher beside the command where the project has one in place", () => {
    expect(words(true)).toContain("Open the project again from its launcher, or with <code>rdd studio</code>.");
  });

  it("names the command alone where there is none", () => {
    for (const launcher of [false, undefined]) {
      expect(words(launcher)).toContain("Open the project again with <code>rdd studio</code>.");
      expect(words(launcher)).not.toContain("launcher");
    }
  });
});
