// Story v2.2/005 (FR-003, FR-005, FR-008): the launcher's icons as the page draws them, ported from the approved Sandbox: the default RDD Studio icon and eight built-ins, original, with no
// letters and no religious, ritual or political symbol. Every face is a rounded square of 64 units. The files the launcher itself uses are rendered from this artwork
// (`src/launcher-assets/`).

import { useEffect, useId, useRef, type ReactNode } from "react";

export type BuiltinId = "studio" | "compass" | "leaf" | "mountains" | "wave" | "bolt" | "cube" | "plane" | "gear";
/** A built-in icon, or an uploaded image (its picture may not have arrived yet). */
export type Face = { readonly kind: "builtin"; readonly id: BuiltinId } | { readonly kind: "upload"; readonly picture: ImageBitmap | undefined };

export const BUILTINS: readonly { readonly id: BuiltinId; readonly name: string }[] = [
  { id: "studio", name: "RDD Studio" },
  { id: "compass", name: "Compass" },
  { id: "leaf", name: "Leaf" },
  { id: "mountains", name: "Mountains" },
  { id: "wave", name: "Wave" },
  { id: "bolt", name: "Bolt" },
  { id: "cube", name: "Cube" },
  { id: "plane", name: "Paper plane" },
  { id: "gear", name: "Gear" },
];
export const DEFAULT_FACE: Face = { kind: "builtin", id: "studio" };
export const faceName = (face: Face): string => (face.kind === "upload" ? "Your image" : (BUILTINS.find((item) => item.id === face.id)?.name ?? "RDD Studio"));

/** An uploaded image, drawn on a canvas in the faces' rounded square: the page loads no image by address (its content security policy allows its own origin only). */
export function Picture({ picture, size }: { picture: ImageBitmap | undefined; size: number }): ReactNode {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (context === null || context === undefined || picture === undefined) return;
    context.clearRect(0, 0, 128, 128);
    context.drawImage(picture, 0, 0, 128, 128);
  }, [picture]);
  return <canvas ref={canvas} data-face="upload" className="launcher-picture" width={128} height={128} style={{ width: size, height: size, borderRadius: (size * CORNER) / 64 }} />;
}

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
/** A built-in face as a group of an SVG drawing. */
export function FaceTile({ face, size, x = 0, y = 0, dim = false, outline }: { face: Extract<Face, { kind: "builtin" }>; size: number; x?: number; y?: number; dim?: boolean; outline?: string }): ReactNode {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <g transform={`translate(${String(x)} ${String(y)}) scale(${String(size / 64)})`} data-face={face.id} style={dim ? { filter: "saturate(0.35) opacity(0.78)" } : undefined}>
      <clipPath id={`${uid}c`}><path d={SQUIRCLE} /></clipPath>
      <g clipPath={`url(#${uid}c)`}>
        <Art id={face.id} uid={uid} />
      </g>
      <path d={SQUIRCLE} fill="none" stroke={outline ?? "rgba(61,64,91,0.45)"} strokeWidth="1.6" />
    </g>
  );
}
