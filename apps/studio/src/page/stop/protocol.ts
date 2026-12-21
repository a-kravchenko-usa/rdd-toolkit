// Story v2.2/005, plan PD-5: the Stop messages as the page sends and reads them. The server's words are three counts and a ticket; nothing else is taken from a reply.

export type StopRequest = { readonly type: "studio-stop-ask" } | { readonly type: "studio-stop"; readonly ticket: string };

export interface StopCounts {
  readonly terminals: number;
  readonly agents: number;
  readonly busy: number;
}

export type StopReply = ({ readonly type: "studio-stop-summary"; readonly ticket: string } & StopCounts) | { readonly type: "studio-stop-accepted" };

export const encodeStop = (request: StopRequest): string => JSON.stringify(request);

const count = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

export function parseStopReply(value: unknown): StopReply | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { type, terminals, agents, busy, ticket } = value as Record<string, unknown>;
  if (type === "studio-stop-accepted") return { type };
  if (type !== "studio-stop-summary" || !count(terminals) || !count(agents) || !count(busy) || typeof ticket !== "string") return undefined;
  return { type, terminals, agents, busy, ticket };
}
