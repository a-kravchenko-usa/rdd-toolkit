import { cookieName } from "./session.js";
import type { Credentials } from "./session.js";

// The request gate (FR-016 to FR-018, FR-020, FR-023, BR-3; plan §4.3). One pure function that every
// HTTP request and every WebSocket upgrade passes before anything else is done with it. Each check fails
// closed. Nothing here reads a body, resolves a route or touches the project.

export interface GateRequest {
  method: string | undefined;
  url: string | undefined;
  /** The headers exactly as received: names and values alternate. Duplicates are visible here, not in the joined map. */
  rawHeaders: readonly string[];
  /** Whether the request is a WebSocket upgrade (the origin is then required). */
  upgrade: boolean;
}

export interface GateInstance {
  readonly port: number;
  readonly credentials: Pick<Credentials, "matchesUnusedLaunch" | "matchesSession">;
}

export type GateDecision =
  | { kind: "refuse"; status: 403 | 413 }
  /** The single request that establishes the session: `/launch` with the unused launch credential. */
  | { kind: "launch"; key: string }
  | { kind: "accept" };

const REFUSE: GateDecision = { kind: "refuse", status: 403 };
const REFUSE_BODY: GateDecision = { kind: "refuse", status: 413 };

/** Every value of the header `name` (case-insensitive), one per occurrence. */
export function headerValues(rawHeaders: readonly string[], name: string): string[] {
  const wanted = name.toLowerCase();
  const values: string[] = [];
  for (let index = 0; index + 1 < rawHeaders.length; index += 2) {
    if ((rawHeaders[index] ?? "").toLowerCase() === wanted) values.push(rawHeaders[index + 1] ?? "");
  }
  return values;
}

/** The value of this instance's own session cookie, or `undefined` when absent; `null` when it appears more than once (ambiguous). No other cookie is read. */
function ownCookie(rawHeaders: readonly string[], port: number): string | undefined | null {
  const name = cookieName(port);
  let found: string | undefined;
  for (const header of headerValues(rawHeaders, "cookie")) {
    for (const pair of header.split(";")) {
      const trimmed = pair.trim();
      const equals = trimmed.indexOf("=");
      if (equals === -1 || trimmed.slice(0, equals) !== name) continue;
      if (found !== undefined) return null;
      found = trimmed.slice(equals + 1);
    }
  }
  return found;
}

/** The credential in `/launch?key=<credential>` (exactly that form), or `undefined`. */
function launchKey(url: string): string | undefined {
  const prefix = "/launch?key=";
  return url.startsWith(prefix) ? url.slice(prefix.length) : undefined;
}

export function gate(request: GateRequest, instance: GateInstance): GateDecision {
  const { rawHeaders } = request;

  // 1. Host: exactly one, exactly this instance's loopback name and port (DNS rebinding).
  const hosts = headerValues(rawHeaders, "host");
  if (hosts.length !== 1 || hosts[0] !== `127.0.0.1:${instance.port}`) return REFUSE;

  // 2. Origin: when sent, exactly this instance's own origin; required for an upgrade (cross-site WebSocket hijacking).
  const origins = headerValues(rawHeaders, "origin");
  if (origins.length > 1) return REFUSE;
  if (origins.length === 1 && origins[0] !== `http://127.0.0.1:${instance.port}`) return REFUSE;
  if (request.upgrade && origins.length === 0) return REFUSE;

  // 3. Fetch metadata (defense in depth): never from another site, nor from another port of this host.
  const sites = headerValues(rawHeaders, "sec-fetch-site");
  if (sites.length > 1) return REFUSE;
  if (sites.length === 1 && sites[0] !== "same-origin" && sites[0] !== "none") return REFUSE;

  // 4. No request carries a body: no endpoint takes one.
  if (headerValues(rawHeaders, "transfer-encoding").length > 0) return REFUSE_BODY;
  const lengths = headerValues(rawHeaders, "content-length");
  if (lengths.length > 1 || (lengths.length === 1 && lengths[0] !== "0")) return REFUSE_BODY;

  // 5. The credential. `/launch` is the one request that may present the launch credential; every other request needs the session.
  const url = request.url ?? "";
  if (url === "/launch" || url.startsWith("/launch?")) {
    const key = launchKey(url);
    if (request.method === "GET" && key !== undefined && !request.upgrade && instance.credentials.matchesUnusedLaunch(key)) return { kind: "launch", key };
    return REFUSE;
  }
  const session = ownCookie(rawHeaders, instance.port);
  if (typeof session === "string" && instance.credentials.matchesSession(session)) return { kind: "accept" };
  return REFUSE;
}
