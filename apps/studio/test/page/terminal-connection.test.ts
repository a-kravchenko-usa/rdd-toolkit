import { describe, expect, it } from "vitest";
import { createConnection } from "../../src/page/connection";
import type { Scheduler, SocketHandlers } from "../../src/page/connection";

// Story v2/004, slice 7 (FR-012, FR-018, PD-4): the page's connection carries the terminal handshake as the first message of every connection, passes
// terminal messages and binary frames on (each proving the channel alive), and sends only on an open channel.

const scheduler: Scheduler = { set: () => 1, clear: () => undefined };

function open() {
  const sent: string[] = [];
  const terminal: unknown[] = [];
  const binary: unknown[] = [];
  let handlers: SocketHandlers | undefined;
  let firstMessage: string | undefined = "AUTH-MESSAGE";
  const connection = createConnection({
    instance: "abc",
    scheduler,
    onChange: () => undefined,
    onOpen: () => firstMessage,
    onTerminalMessage: (message) => void terminal.push(message),
    onBinary: (data) => void binary.push(data),
    createSocket: (created) => {
      handlers = created;
      return { close: () => undefined, send: (text) => void sent.push(text), sendBinary: () => undefined };
    },
  });
  connection.start();
  return {
    connection,
    sent,
    terminal,
    binary,
    handlers: () => handlers as SocketHandlers,
    hello: () => handlers?.message(JSON.stringify({ type: "hello", instance: "abc" })),
    nothingToSend: () => void (firstMessage = undefined),
  };
}

describe("the terminal handshake and messages on the connection", () => {
  it("sends the first message the page gives, at once when the socket opens and before the instance's hello, and nothing when it gives none", () => {
    const page = open();
    page.handlers().open();
    expect(page.sent).toEqual(["AUTH-MESSAGE"]);
    const second = open();
    second.nothingToSend();
    second.handlers().open();
    expect(second.sent).toEqual([]);
  });

  it("passes terminal messages and binary frames on only once the instance is confirmed, and ignores them before", () => {
    const page = open();
    page.handlers().open();
    page.handlers().message(JSON.stringify({ type: "terminals", status: "available", items: [] }));
    page.handlers().message(new ArrayBuffer(20));
    expect(page.terminal).toEqual([]);
    expect(page.binary).toEqual([]);
    page.hello();
    page.handlers().message(JSON.stringify({ type: "terminals", status: "available", items: [] }));
    page.handlers().message(JSON.stringify({ type: "capability", value: "v" }));
    page.handlers().message(JSON.stringify({ type: "unknown-kind" }));
    const frame = new Uint8Array([1, 2, 3]);
    page.handlers().message(frame);
    expect(page.terminal).toHaveLength(2);
    expect(page.binary).toEqual([frame]);
  });

  it("sends on request only while connected, and says when it could not", () => {
    const page = open();
    expect(page.connection.send("x")).toBe(false);
    page.handlers().open();
    page.hello();
    expect(page.connection.send("hello")).toBe(true);
    expect(page.sent).toEqual(["AUTH-MESSAGE", "hello"]);
  });

  it("a hello of another instance still ends the connection for good, and nothing is sent to it afterwards", () => {
    const page = open();
    page.handlers().open();
    page.handlers().message(JSON.stringify({ type: "hello", instance: "other" }));
    expect(page.connection.state()).toBe("stopped");
    expect(page.connection.send("x")).toBe(false);
  });
});
