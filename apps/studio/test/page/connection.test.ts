import { describe, expect, it } from "vitest";
import { RETRY_DELAYS_MS, SILENCE_MS, STOPPED_CODE, createConnection } from "../../src/page/connection";
import type { ConnectionState, Scheduler, SocketHandlers } from "../../src/page/connection";

// Story v2/002, slice 4: the page's connection state machine with a fake socket and a fake scheduler
// (FR-025, BR-9; AC-033, EC-4, EC-5).

class FakeScheduler implements Scheduler {
  now = 0;
  #next = 1;
  readonly #timers = new Map<number, { at: number; callback: () => void }>();
  set(callback: () => void, ms: number): unknown {
    const id = this.#next++;
    this.#timers.set(id, { at: this.now + ms, callback });
    return id;
  }
  clear(handle: unknown): void {
    this.#timers.delete(handle as number);
  }
  /** Runs every timer that falls due within `ms`, in order, as time passes. */
  advance(ms: number): void {
    const end = this.now + ms;
    for (;;) {
      const due = [...this.#timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (due === undefined) break;
      this.#timers.delete(due[0]);
      this.now = due[1].at;
      due[1].callback();
    }
    this.now = end;
  }
  pending(): number {
    return this.#timers.size;
  }
}

interface Created {
  handlers: SocketHandlers;
  closed: boolean;
}

function setup(options: { instance?: string } = {}) {
  const scheduler = new FakeScheduler();
  const sockets: Created[] = [];
  const states: ConnectionState[] = [];
  const connection = createConnection({
    instance: options.instance ?? "abc",
    scheduler,
    onChange: (state) => void states.push(state),
    createSocket: (handlers) => {
      const created: Created = { handlers, closed: false };
      sockets.push(created);
      return { close: () => void (created.closed = true), send: () => undefined, sendBinary: () => undefined };
    },
  });
  const latest = (): Created => sockets[sockets.length - 1] as Created;
  const hello = (instance = "abc"): void => latest().handlers.message(JSON.stringify({ type: "hello", instance }));
  return { scheduler, sockets, states, connection, latest, hello };
}

describe("a connection that is established and kept (AC-033)", () => {
  it("starts connecting, is connected after the hello of its own instance, and stays connected while the heartbeat arrives", () => {
    const { scheduler, connection, hello, latest, states } = setup();
    expect(connection.state()).toBe("connecting");
    connection.start();
    expect(connection.state()).toBe("connecting");
    latest().handlers.open();
    expect(connection.state()).toBe("connecting");
    hello();
    expect(connection.state()).toBe("connected");
    for (let beat = 0; beat < 10; beat++) {
      scheduler.advance(10_000);
      latest().handlers.message(JSON.stringify({ type: "heartbeat" }));
    }
    expect(connection.state()).toBe("connected");
    expect(states).toEqual(["connected"]);
  });

  it("starts only once", () => {
    const { connection, sockets } = setup();
    connection.start();
    connection.start();
    expect(sockets).toHaveLength(1);
  });

  it("ignores a message that is not JSON, not an object, or unknown, and a heartbeat before the hello", () => {
    const { connection, latest, states } = setup();
    connection.start();
    for (const data of ["not json", "42", "null", JSON.stringify({ type: "other" }), JSON.stringify({ type: "heartbeat" }), new ArrayBuffer(4), undefined]) latest().handlers.message(data);
    expect(connection.state()).toBe("connecting");
    expect(states).toEqual([]);
  });
});

describe("when the instance ends or is not the one the page came from (EC-4, BR-9)", () => {
  it("says stopped on the stopped close code, closes nothing else, and never reconnects", () => {
    const { scheduler, connection, hello, latest, sockets, states } = setup();
    connection.start();
    hello();
    latest().handlers.close(STOPPED_CODE);
    expect(connection.state()).toBe("stopped");
    scheduler.advance(120_000);
    expect(sockets).toHaveLength(1);
    expect(states).toEqual(["connected", "stopped"]);
  });

  it("says stopped, closes the socket and never reconnects when the hello names another instance (a later instance on the same port)", () => {
    const { scheduler, connection, hello, latest, sockets } = setup();
    connection.start();
    hello("someone-else");
    expect(connection.state()).toBe("stopped");
    expect(latest().closed).toBe(true);
    scheduler.advance(120_000);
    expect(sockets).toHaveLength(1);
  });
});

describe("when the connection is lost (EC-5)", () => {
  it("says disconnected within the silence limit when nothing arrives, then reconnects after the first pause", () => {
    const { scheduler, connection, hello, latest, sockets, states } = setup();
    connection.start();
    hello();
    scheduler.advance(SILENCE_MS - 1);
    expect(connection.state()).toBe("connected");
    scheduler.advance(1);
    expect(connection.state()).toBe("disconnected");
    expect(sockets[0]?.closed).toBe(true);
    scheduler.advance(RETRY_DELAYS_MS[0] ?? 0);
    expect(sockets).toHaveLength(2);
    hello();
    expect(connection.state()).toBe("connected");
    expect(states).toEqual(["connected", "disconnected", "connected"]);
    void latest;
  });

  it("makes at most five attempts, after 1, 2, 4, 8 and 16 seconds, then gives up and says so", () => {
    const { scheduler, connection, hello, latest, sockets, states } = setup();
    connection.start();
    hello();
    latest().handlers.close(1006);
    expect(connection.state()).toBe("disconnected");
    const created: number[] = [];
    for (const delay of RETRY_DELAYS_MS) {
      scheduler.advance(delay - 1);
      expect(sockets).toHaveLength(created.length + 1);
      scheduler.advance(1);
      created.push(sockets.length);
      expect(sockets).toHaveLength(created.length + 1);
      // The attempt is refused (another program holds the port, or nothing does): it never opens.
      latest().handlers.close(1006);
    }
    expect(connection.state()).toBe("gave-up");
    expect(sockets).toHaveLength(6);
    scheduler.advance(600_000);
    expect(sockets).toHaveLength(6);
    expect(scheduler.pending()).toBe(0);
    expect(states).toEqual(["connected", "disconnected", "gave-up"]);
  });

  it("counts a refused first connection as lost, and an error like a close", () => {
    const { scheduler, connection, latest, sockets } = setup();
    connection.start();
    latest().handlers.error();
    expect(connection.state()).toBe("disconnected");
    latest().handlers.close(1006);
    scheduler.advance(1000);
    expect(sockets).toHaveLength(2);
  });

  it("starts the attempts over after a reconnection that succeeded", () => {
    const { scheduler, connection, hello, latest, sockets } = setup();
    connection.start();
    hello();
    latest().handlers.close(1006);
    scheduler.advance(1000);
    hello();
    expect(connection.state()).toBe("connected");
    latest().handlers.close(1006);
    scheduler.advance(999);
    expect(sockets).toHaveLength(2);
    scheduler.advance(1);
    expect(sockets).toHaveLength(3);
  });

  it("ignores events of a socket it already let go of", () => {
    const { connection, hello, latest, sockets, scheduler, states } = setup();
    connection.start();
    hello();
    const old = latest();
    old.handlers.close(1006);
    scheduler.advance(1000);
    expect(sockets).toHaveLength(2);
    old.handlers.message(JSON.stringify({ type: "hello", instance: "other" }));
    old.handlers.close(STOPPED_CODE);
    old.handlers.error();
    expect(connection.state()).toBe("disconnected");
    expect(states).toEqual(["connected", "disconnected"]);
  });

  it("stops for good when the page goes away, with no further state and no reconnection", () => {
    const { scheduler, connection, hello, latest, sockets, states } = setup();
    connection.start();
    hello();
    connection.stop();
    expect(latest().closed).toBe(true);
    latest().handlers.close(1006);
    scheduler.advance(600_000);
    expect(sockets).toHaveLength(1);
    expect(states).toEqual(["connected"]);
    expect(scheduler.pending()).toBe(0);
  });
});

describe("only the factory's address is ever used", () => {
  it("creates every socket through the factory and nowhere else", () => {
    const { scheduler, connection, sockets, latest } = setup();
    connection.start();
    for (let index = 0; index < 5; index++) {
      latest().handlers.close(1006);
      scheduler.advance(20_000);
    }
    expect(sockets.length).toBe(6);
  });
});

describe("project messages and resynchronization (Story v2/003)", () => {
  function withMessages() {
    const scheduler = new FakeScheduler();
    const sockets: Created[] = [];
    const states: ConnectionState[] = [];
    const received: unknown[] = [];
    const connection = createConnection({
      instance: "abc",
      scheduler,
      onChange: (state) => void states.push(state),
      onMessage: (message) => void received.push(message),
      createSocket: (handlers) => {
        const created: Created = { handlers, closed: false };
        sockets.push(created);
        return { close: () => void (created.closed = true), send: () => undefined, sendBinary: () => undefined };
      },
    });
    const latest = (): Created => sockets[sockets.length - 1] as Created;
    return { scheduler, sockets, states, received, connection, latest };
  }

  it("passes `state`, `changes` and `activity` on once connected, never before the hello, and never anything else", () => {
    const { connection, latest, received } = withMessages();
    connection.start();
    latest().handlers.message(JSON.stringify({ type: "state", seq: 1 }));
    expect(received).toEqual([]);
    latest().handlers.message(JSON.stringify({ type: "hello", instance: "abc" }));
    for (const type of ["state", "changes", "activity", "heartbeat", "unknown"]) latest().handlers.message(JSON.stringify({ type, n: 1 }));
    latest().handlers.message("not json");
    expect(received.map((m) => (m as { type: string }).type)).toEqual(["state", "changes", "activity"]);
  });

  it("takes a project message as proof that the channel is alive, like a heartbeat", () => {
    const { scheduler, connection, latest, states } = withMessages();
    connection.start();
    latest().handlers.message(JSON.stringify({ type: "hello", instance: "abc" }));
    for (let index = 0; index < 5; index++) {
      scheduler.advance(SILENCE_MS - 1_000);
      latest().handlers.message(JSON.stringify({ type: "changes", base: index, seq: index + 1, ops: [] }));
    }
    expect(connection.state()).toBe("connected");
    expect(states).toEqual(["connected"]);
    scheduler.advance(SILENCE_MS + 1);
    expect(connection.state()).toBe("disconnected");
  });

  it("closes the channel and reconnects through the same bounded attempts when asked to resynchronize, and not otherwise", () => {
    const { scheduler, sockets, connection, latest, states } = withMessages();
    connection.resync();
    expect(sockets).toHaveLength(0);
    connection.start();
    connection.resync();
    expect(sockets).toHaveLength(1);
    latest().handlers.message(JSON.stringify({ type: "hello", instance: "abc" }));
    connection.resync();
    expect(sockets[0]?.closed).toBe(true);
    expect(connection.state()).toBe("disconnected");
    scheduler.advance(RETRY_DELAYS_MS[0] as number);
    expect(sockets).toHaveLength(2);
    latest().handlers.message(JSON.stringify({ type: "hello", instance: "abc" }));
    expect(states).toEqual(["connected", "disconnected", "connected"]);
    connection.stop();
    connection.resync();
    expect(sockets).toHaveLength(2);
  });
});
