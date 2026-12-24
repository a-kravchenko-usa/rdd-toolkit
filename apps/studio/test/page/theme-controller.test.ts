import { describe, expect, it } from "vitest";
import { ThemeController } from "../../src/page/theme/controller.js";

// Story v3.1/007 (T-3; plan 4.4; FR-019, FR-020): the page's choice against its own answer and the news of others.

function page(live = true) {
  const sent: Array<Record<string, unknown>> = [];
  let drawn = 0;
  const controller = new ThemeController("auto", () => drawn++);
  controller.connect((text) => (sent.push(JSON.parse(text) as Record<string, unknown>), true));
  controller.setLive(live);
  return {
    controller,
    sent,
    drawn: () => drawn,
    news: (theme: string) => controller.receive({ type: "theme-state", theme }),
    answer: (id: number, remembered: boolean) => controller.receive({ type: "theme-result", id, remembered }),
  };
}

describe("the page's choice of theme", () => {
  it("follows what the server says, and ignores what is not a theme", () => {
    const { controller, news, drawn } = page();
    news("dark");
    expect(controller.model).toEqual({ choice: "dark", unremembered: 0 });
    news("dark");
    news("system");
    controller.receive(null);
    controller.receive({ type: "theme-state" });
    expect([controller.model.choice, drawn()]).toEqual(["dark", 1]);
  });

  it("shows a choice at once, asks for it in exactly these words, and waits for its answer before following again", () => {
    const { controller, sent, news, answer } = page();
    controller.choose("light");
    expect([controller.model, sent]).toEqual([{ choice: "light", unremembered: 0 }, [{ type: "theme-set", id: 1, theme: "light" }]]);
    news("dark");
    expect(controller.model.choice).toBe("light");
    answer(1, true);
    news("dark");
    expect(controller.model).toEqual({ choice: "dark", unremembered: 0 });
  });

  it("takes only the answer to the last of quick choices", () => {
    const { controller, news, answer } = page();
    controller.choose("light");
    controller.choose("dark");
    answer(1, false);
    news("light");
    expect(controller.model).toEqual({ choice: "dark", unremembered: 0 });
    answer(2, true);
    news("auto");
    expect(controller.model.choice).toBe("auto");
  });

  it("keeps a choice that is not remembered to itself, until a later one is remembered", () => {
    const { controller, news, answer } = page();
    controller.choose("dark");
    answer(1, false);
    expect(controller.model).toEqual({ choice: "dark", unremembered: 1 });
    news("light");
    expect(controller.model.choice).toBe("dark");
    controller.choose("light");
    answer(2, true);
    news("auto");
    expect(controller.model).toEqual({ choice: "auto", unremembered: 0 });
  });

  it("asks nothing without a channel, says so for each such choice, and keeps it when the channel returns", () => {
    const { controller, sent, news } = page(false);
    controller.choose("light");
    controller.choose("dark");
    expect([controller.model, sent]).toEqual([{ choice: "dark", unremembered: 2 }, []]);
    controller.setLive(true);
    news("auto");
    expect(controller.model.choice).toBe("dark");
  });

  it("counts an answer that can no longer come as not remembered", () => {
    const { controller, answer } = page();
    controller.choose("dark");
    controller.setLive(false);
    expect(controller.model).toEqual({ choice: "dark", unremembered: 1 });
    answer(1, true);
    expect(controller.model.unremembered).toBe(1);
  });

  it("changes nothing when the current choice is chosen again", () => {
    const { controller, sent, drawn } = page();
    controller.choose("auto");
    expect([sent, drawn()]).toEqual([[], 0]);
  });
});
