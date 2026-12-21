// Story v2.2/005 Sandbox (mock only): THE LAUNCHER'S ICON. The default RDD Studio icon, a candidate set of eight built-in icons (original, no
// religious, ritual or political symbol, no letters), and the face of an uploaded PNG. Every face is a rounded square of 64 units, drawn as a
// group so that an object of the world can place it, size it and clip it. The built-in set's count and artwork are candidates for the
// Product Owner (plan section 12, point 6).

import { useId, type ReactNode } from "react";

export type Face = { kind: "builtin"; id: BuiltinId } | { kind: "upload"; url: string; name: string };
export type BuiltinId = "studio" | "compass" | "leaf" | "mountains" | "wave" | "bolt" | "cube" | "plane" | "gear";

export interface Builtin { id: BuiltinId; name: string; note: string }
export const BUILTINS: readonly Builtin[] = [
  { id: "studio", name: "RDD Studio", note: "the default: a small planet under a pastel sky" },
  { id: "compass", name: "Compass", note: "blue" },
  { id: "leaf", name: "Leaf", note: "green" },
  { id: "mountains", name: "Mountains", note: "peach" },
  { id: "wave", name: "Wave", note: "blue" },
  { id: "bolt", name: "Bolt", note: "gold" },
  { id: "cube", name: "Cube", note: "coral" },
  { id: "plane", name: "Paper plane", note: "lavender" },
  { id: "gear", name: "Gear", note: "ink" },
];
export const DEFAULT_FACE: Face = { kind: "builtin", id: "studio" };
export const faceName = (face: Face): string => (face.kind === "upload" ? `Uploaded image (${face.name})` : BUILTINS.find((b) => b.id === face.id)!.name);

const INK = "#3d405b";
const CREAM = "#fffaf5";
export const CORNER = 15;
const SQUIRCLE = `M${CORNER} 0H${64 - CORNER}Q64 0 64 ${CORNER}V${64 - CORNER}Q64 64 ${64 - CORNER} 64H${CORNER}Q0 64 0 ${64 - CORNER}V${CORNER}Q0 0 ${CORNER} 0Z`;

function gearPath(): string {
  const teeth = 8;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const w = Math.PI / teeth / 2.1;
    const r1 = 14.5;
    const r2 = 19.5;
    const at = (r: number, t: number): string => `${(32 + Math.cos(t) * r).toFixed(2)} ${(32 + Math.sin(t) * r).toFixed(2)}`;
    pts.push(`${i === 0 ? "M" : "L"}${at(r1, a - w * 1.6)}L${at(r2, a - w)}L${at(r2, a + w)}L${at(r1, a + w * 1.6)}`);
  }
  return `${pts.join("")}Z`;
}

/** The artwork of one built-in icon, in the 64-unit square. */
function Art({ id, uid }: { id: BuiltinId; uid: string }): ReactNode {
  switch (id) {
    case "studio":
      return (
        <>
          <defs><linearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bfe0f2" /><stop offset="1" stopColor="#fbe3d3" /></linearGradient></defs>
          <rect width="64" height="64" fill={`url(#${uid}s)`} />
          <circle cx="49" cy="17" r="7" fill="#ffe29a" />
          <circle cx="14" cy="86" r="52" fill="#6f9d7e" />
          <circle cx="14" cy="86" r="52" fill="none" stroke="#8cbb9b" strokeWidth="3" />
          <rect x="17" y="33" width="12" height="20" rx="1.5" fill={CREAM} />
          <rect x="31" y="39" width="10" height="14" rx="1.5" fill="#e07a5f" />
          <path d="M20 37h2.4v2.4H20zM24.4 37h2.4v2.4h-2.4zM20 42h2.4v2.4H20zM24.4 42h2.4v2.4h-2.4z" fill="#9bb7c8" />
          <rect x="34" y="43" width="2.6" height="3" fill={CREAM} />
        </>
      );
    case "compass":
      return (
        <>
          <rect width="64" height="64" fill="#4f7fb5" />
          <circle cx="32" cy="32" r="21" fill="#3f6a9c" stroke={CREAM} strokeWidth="3.4" />
          <path d="M32 14.5L38 32 32 49.5 26 32Z" fill={CREAM} />
          <path d="M32 14.5L38 32H26Z" fill="#e07a5f" />
          <circle cx="32" cy="32" r="2.6" fill={INK} />
        </>
      );
    case "leaf":
      return (
        <>
          <rect width="64" height="64" fill="#6f9d7e" />
          <path d="M16 47C14 26 28 13 49 14 50 34 40 49 16 47Z" fill={CREAM} />
          <path d="M18 45C26 36 33 28 42 21" fill="none" stroke="#6f9d7e" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case "mountains":
      return (
        <>
          <defs><linearGradient id={`${uid}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2a38c" /><stop offset="1" stopColor="#fbe3d3" /></linearGradient></defs>
          <rect width="64" height="64" fill={`url(#${uid}m)`} />
          <circle cx="46" cy="19" r="6.5" fill="#fff3c4" />
          <path d="M-2 56L20 24 36 46 44 36 66 60V66H-2Z" fill="#8e9aa8" />
          <path d="M4 66L26 30 50 66Z" fill={INK} />
          <path d="M26 30L31.5 38 26 36 21 38Z" fill={CREAM} />
        </>
      );
    case "wave":
      return (
        <>
          <rect width="64" height="64" fill="#3f6a9c" />
          <path d="M6 24Q15 14 24 24T42 24T60 24" fill="none" stroke="#cfe2f4" strokeWidth="4.4" strokeLinecap="round" />
          <path d="M6 36Q15 26 24 36T42 36T60 36" fill="none" stroke={CREAM} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M6 48Q15 38 24 48T42 48T60 48" fill="none" stroke="#cfe2f4" strokeWidth="4.4" strokeLinecap="round" />
        </>
      );
    case "bolt":
      return (
        <>
          <rect width="64" height="64" fill="#e0ae4c" />
          <path d="M37 8L16 36H29L26 56 48 26H34Z" fill={INK} />
        </>
      );
    case "cube":
      return (
        <>
          <rect width="64" height="64" fill="#e07a5f" />
          <path d="M32 11L50 21.5V42.5L32 53 14 42.5V21.5Z" fill="#f6d4c6" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 32L14 21.5M32 32L50 21.5M32 32V53" fill="none" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 11L50 21.5 32 32 14 21.5Z" fill={CREAM} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        </>
      );
    case "plane":
      return (
        <>
          <rect width="64" height="64" fill="#9b95c4" />
          <path d="M11 30L53 12 40 52 30 37Z" fill={CREAM} />
          <path d="M30 37L53 12 27 33Z" fill="#dcd8f0" />
          <path d="M30 37L28 47 35 41Z" fill="#c4bfe3" />
        </>
      );
    case "gear":
      return (
        <>
          <rect width="64" height="64" fill={INK} />
          <path d={gearPath()} fill={CREAM} />
          <circle cx="32" cy="32" r="7" fill={INK} />
        </>
      );
  }
}

/**
 * The face as a group of `size` units at (x, y). A built-in is drawn as above; an uploaded PNG is cropped to the same rounded square and
 * drawn "slice" (the whole image is square by the rules, so nothing is cut). `dim` washes it out (a launcher that needs attention).
 */
export function FaceTile({ face, size, x = 0, y = 0, dim = false, outline }: { face: Face; size: number; x?: number; y?: number; dim?: boolean; outline?: string }): ReactNode {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 64)})`} data-face={face.kind === "upload" ? "upload" : face.id} style={dim ? { filter: "saturate(0.35) opacity(0.78)" } : undefined}>
      <clipPath id={`${uid}c`}><path d={SQUIRCLE} /></clipPath>
      <g clipPath={`url(#${uid}c)`}>
        {face.kind === "upload" ? <image href={face.url} width="64" height="64" preserveAspectRatio="xMidYMid slice" /> : <Art id={face.id} uid={uid} />}
      </g>
      <path d={SQUIRCLE} fill="none" stroke={outline ?? "rgba(61,64,91,0.45)"} strokeWidth="1.6" />
    </g>
  );
}

/** A standalone tile for the interfaces (HTML around it). */
export function FaceImage({ face, size, dim, label }: { face: Face; size: number; dim?: boolean; label?: string }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role={label === undefined ? undefined : "img"} aria-label={label} aria-hidden={label === undefined ? true : undefined} style={{ display: "block", flex: "none" }}>
      <FaceTile face={face} size={64} dim={dim === true} />
    </svg>
  );
}

// ---- the upload rules (plan PD-10, mock: the wording is the plan's reason classes) ----

export const PNG_LIMITS = { min: 256, max: 4096, bytes: 5 * 1024 * 1024 } as const;
export interface Probe { signature: boolean; complete: boolean; animated: boolean; width: number; height: number; bytes: number }

/** The reason an image is refused, in words, or `undefined` when it is accepted. The first failing rule wins, in the plan's order. */
export function refusalOf(p: Probe): string | undefined {
  if (!p.signature) return "That file is not a PNG. Choose a PNG image.";
  if (!p.complete) return "That PNG is incomplete. Choose a complete PNG image.";
  if (p.animated) return "That PNG is animated. Choose a still image.";
  if (p.bytes > PNG_LIMITS.bytes) return "That image is larger than 5 MiB. Choose a smaller file.";
  if (p.width !== p.height) return "That image is not square. Choose a square image.";
  if (p.width < PNG_LIMITS.min) return `That image is smaller than ${String(PNG_LIMITS.min)} pixels. Choose a larger image.`;
  if (p.width > PNG_LIMITS.max) return `That image is larger than ${PNG_LIMITS.max.toLocaleString("en-US")} pixels. Choose a smaller image.`;
  return undefined;
}

export interface Sample { id: string; label: string; probe: Probe; draw: (ctx: CanvasRenderingContext2D, side: number) => void; side: number }

/** Fictional pictures for the prototype, drawn once into canvases; nothing is read from the disk. */
export const SAMPLES: readonly Sample[] = [
  {
    id: "logo", label: "a valid logo (512 px)", side: 512, probe: { signature: true, complete: true, animated: false, width: 512, height: 512, bytes: 41_000 },
    draw: (c, s) => {
      c.fillStyle = "#1f2a44"; c.fillRect(0, 0, s, s);
      c.fillStyle = "#ffd166"; c.beginPath(); c.arc(s * 0.5, s * 0.46, s * 0.26, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ef476f"; c.beginPath(); c.moveTo(s * 0.22, s * 0.8); c.lineTo(s * 0.5, s * 0.42); c.lineTo(s * 0.78, s * 0.8); c.closePath(); c.fill();
    },
  },
  {
    id: "photo", label: "a valid picture, full bleed (1,024 px)", side: 512, probe: { signature: true, complete: true, animated: false, width: 1024, height: 1024, bytes: 1_900_000 },
    draw: (c, s) => {
      const g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, "#06d6a0"); g.addColorStop(0.55, "#118ab2"); g.addColorStop(1, "#073b4c");
      c.fillStyle = g; c.fillRect(0, 0, s, s);
      c.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(((i * 97) % 480) + 16, ((i * 151) % 440) + 40, 12 + (i % 4) * 8, 0, Math.PI * 2); c.fill(); }
    },
  },
  { id: "wide", label: "not square (640 × 320)", side: 320, probe: { signature: true, complete: true, animated: false, width: 640, height: 320, bytes: 30_000 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
  { id: "tiny", label: "too small (128 px)", side: 128, probe: { signature: true, complete: true, animated: false, width: 128, height: 128, bytes: 4_000 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
  { id: "huge", label: "too large (8,192 px)", side: 128, probe: { signature: true, complete: true, animated: false, width: 8192, height: 8192, bytes: 3_000_000 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
  { id: "heavy", label: "too many bytes (9 MiB)", side: 128, probe: { signature: true, complete: true, animated: false, width: 2048, height: 2048, bytes: 9 * 1024 * 1024 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
  { id: "text", label: "not a PNG (a .png name, text inside)", side: 128, probe: { signature: false, complete: true, animated: false, width: 0, height: 0, bytes: 900 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
  { id: "cut", label: "incomplete (cut short)", side: 128, probe: { signature: true, complete: false, animated: false, width: 512, height: 512, bytes: 20_000 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
  { id: "moving", label: "animated", side: 128, probe: { signature: true, complete: true, animated: true, width: 512, height: 512, bytes: 120_000 }, draw: (c, s) => { c.fillStyle = "#8d99ae"; c.fillRect(0, 0, s, s); } },
];

const cache = new Map<string, string>();
/** The picture of a sample as a data address (the prototype only; the real page draws a chosen file with `createImageBitmap`, plan PD-10). */
export function sampleUrl(sample: Sample): string {
  const hit = cache.get(sample.id);
  if (hit !== undefined) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = sample.side;
  const ctx = canvas.getContext("2d");
  if (ctx === null) return "";
  sample.draw(ctx, sample.side);
  const url = canvas.toDataURL("image/png");
  cache.set(sample.id, url);
  return url;
}
