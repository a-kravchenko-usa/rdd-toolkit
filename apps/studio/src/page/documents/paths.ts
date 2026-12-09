// Story v2/005, plan §2.3 (FR-032; AC-039, AC-040): the resolution of a link target, as a pure function. A target with no scheme is a path relative to the
// DIRECTORY of the containing document, with `%` escapes decoded ONCE, a `#fragment` naming a heading anchor, and a target beginning with `/` meaning relative to the
// PROJECT ROOT (never to the Studio server). A target with a query is an unsupported form. `http` and `https` are external; every other scheme (`javascript:`, `data:`,
// `file:`, `vbscript:`, `mailto:` and any other) and a network-path reference (`//host`) is inert text. A target that climbs above the project root is outside the project.

export type Resolved =
  | { readonly kind: "external"; readonly href: string }
  | { readonly kind: "inert" }
  | { readonly kind: "unsupported" }
  | { readonly kind: "outside" }
  | { readonly kind: "internal"; readonly path: string; readonly fragment: string | undefined };

const SCHEME = /^([a-zA-Z][a-zA-Z0-9+.-]*):/;

export function resolveLink(target: string, fromPath: string): Resolved {
  const scheme = SCHEME.exec(target);
  if (scheme !== null) {
    const name = (scheme[1] ?? "").toLowerCase();
    return name === "http" || name === "https" ? { kind: "external", href: target } : { kind: "inert" };
  }
  if (target.startsWith("//") || target.startsWith("\\\\")) return { kind: "inert" };
  const hash = target.indexOf("#");
  const rawPath = hash >= 0 ? target.slice(0, hash) : target;
  let fragment: string | undefined;
  if (hash >= 0) {
    const raw = target.slice(hash + 1);
    try {
      fragment = decodeURIComponent(raw);
    } catch {
      fragment = raw;
    }
  }
  if (rawPath.includes("?")) return { kind: "unsupported" };
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return { kind: "unsupported" };
  }
  if (decoded === "") return fragment === undefined || fragment === "" ? { kind: "unsupported" } : { kind: "internal", path: fromPath, fragment };
  const out = decoded.startsWith("/") ? [] : fromPath.split("/").slice(0, -1);
  for (const segment of decoded.split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      if (out.length === 0) return { kind: "outside" };
      out.pop();
    } else out.push(segment);
  }
  if (out.length === 0) return { kind: "unsupported" };
  return { kind: "internal", path: out.join("/"), fragment: fragment === "" ? undefined : fragment };
}
