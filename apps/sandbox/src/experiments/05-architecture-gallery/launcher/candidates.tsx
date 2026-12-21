// Story v2.2/005 Sandbox (mock only): FIVE CANDIDATES for the launcher object in the top-right area of the world (FR-029). None is a rocket, a
// satellite, a kite, a fruit tree, a scroll, a cloud or a window, and none carries a religious, ritual or political symbol. Each is drawn in
// the five states of FR-002; every state says what is true in WORDS on an opaque plate (never colour alone). Three candidates live in the
// narrow band along the top edge (they stay above Studio's pinned document window, which starts 52 px down); two are taller sky objects.
// A drawing only: the stage lays one native button over it.

import type { ReactNode } from "react";
import { SKY_EDGE, SKY_INK, SKY_PLATE, measureText, type Theme } from "../../../world.js";
import { sans } from "../paper.js";
import { FaceTile, type Face } from "./faces.js";

export type CandidateId = "tile";
export type LauncherState = "unavailable" | "none" | "present" | "attention" | "working";
export type Reason = "missing" | "altered" | "outdated" | "unfinished" | "unreadable";
export type Unavailable = "platform" | "session" | "tool";

export interface Look {
  theme: Theme; state: LauncherState; face: Face; name: string; reason: Reason;
  /** The launcher is being made and its icon has not landed yet: the slot for the icon is drawn empty. */
  pending?: boolean | undefined;
}

export const STATES: readonly { id: LauncherState; label: string }[] = [
  { id: "none", label: "none yet" },
  { id: "present", label: "present" },
  { id: "attention", label: "needs attention" },
  { id: "working", label: "working" },
  { id: "unavailable", label: "unavailable" },
];
export const REASONS: readonly Reason[] = ["missing", "altered", "outdated", "unfinished", "unreadable"];

/** The words of the plate: the state in words, which is also the start of the button's accessible name. */
export function wordsOf(look: Look): string {
  switch (look.state) {
    case "unavailable": return "Launcher unavailable";
    case "none": return "Make a launcher";
    case "attention": return `Needs attention: ${look.reason}`;
    case "working": return "Working";
    case "present": return cut(look.name, 124);
  }
}
/** The name cut with an ellipsis when it does not fit the plate (the full name is in the accessible name and the tooltip). */
function cut(text: string, room: number): string {
  if (measureText(text, 11, 700, sans) <= room) return text;
  let kept = text.length;
  while (kept > 1 && measureText(`${text.slice(0, kept)}…`, 11, 700, sans) > room) kept--;
  return `${text.slice(0, kept)}…`;
}

export const tokens = (theme: Theme) => {
  const light = theme === "light";
  return {
    ink: SKY_INK[theme],
    muted: light ? "#5c5f77" : "#cfc8e4",
    plate: SKY_PLATE[theme],
    edge: SKY_EDGE[theme],
    /** Outlines of ghosts and of the plate in a state that needs to be seen (a 3 to 1 line against the sky). */
    strong: light ? "#93786f" : "#a39dd4",
    warn: light ? "#f0b429" : "#e0a93a",
    wood: light ? "#a57f59" : "#cfa781",
    shade: light ? "rgba(120,80,70,0.30)" : "rgba(0,0,0,0.42)",
    ghost: light ? "rgba(255,250,245,0.62)" : "rgba(45,42,69,0.62)",
    cream: "#fffaf5",
  };
};

const PLATE_H = 22;
const FONT = 11;

/** The plate for the words, `w` wide at (x, y); an attention mark in front, or three dots after, where the state needs them. */
function Plate({ x, y, w, look }: { x: number; y: number; w: number; look: Look }): ReactNode {
  const t = tokens(look.theme);
  const words = wordsOf(look);
  const ghost = look.state === "none" || look.state === "unavailable";
  const lead = look.state === "attention" ? 18 : 0;
  const stroke = look.state === "attention" ? (look.theme === "light" ? "#b26a00" : "#e0a93a") : ghost ? t.strong : t.edge;
  return (
    <g data-plate={look.state}>
      <rect x={x} y={y} width={w} height={PLATE_H} rx={PLATE_H / 2} fill={t.plate} stroke={stroke} strokeWidth={look.state === "attention" ? 1.8 : 1.3} strokeDasharray={ghost ? "4 3" : undefined} />
      {look.state === "attention" ? (
        <g transform={`translate(${String(x + 13)} ${String(y + PLATE_H / 2)})`}>
          <circle r="7" fill={t.warn} stroke={t.ink} strokeWidth="1.2" />
          <text y="0.5" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="10" fill="#3d405b">!</text>
        </g>
      ) : null}
      <text x={x + 11 + lead} y={y + PLATE_H / 2 + 0.5} dominantBaseline="central" fontFamily={sans} fontWeight="700" fontSize={FONT} fill={look.state === "unavailable" ? t.muted : t.ink}>{words}</text>
      {look.state === "working" ? (
        <g className="lc-dots" fill={t.ink}>
          {[0, 1, 2].map((i) => <circle key={i} cx={x + w - 24 + i * 7} cy={y + PLATE_H / 2 + 3} r="1.8" style={{ animationDelay: `${String(i * 0.18)}s` }} />)}
        </g>
      ) : null}
    </g>
  );
}
export const plateWidth = (look: Look): number => Math.ceil(measureText(wordsOf(look), FONT, 700, sans)) + 22 + (look.state === "attention" ? 18 : look.state === "working" ? 24 : 0);

/** The corner badges that say, besides the words, that something is wrong or off. */
function Badge({ kind, x, y, theme }: { kind: "attention" | "unavailable"; x: number; y: number; theme: Theme }): ReactNode {
  const t = tokens(theme);
  return (
    <g transform={`translate(${String(x)} ${String(y)})`} data-badge={kind}>
      <circle r="8.5" fill={kind === "attention" ? t.warn : t.plate} stroke={t.ink} strokeWidth="1.3" />
      {kind === "attention" ? <text y="0.6" textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontWeight="800" fontSize="12" fill="#3d405b">!</text> : <path d="M-4.4 0H4.4" stroke={t.ink} strokeWidth="2" strokeLinecap="round" />}
    </g>
  );
}

export interface Drawn { width: number; height: number; node: ReactNode; /** Where the face is (object coordinates), for the transition after creation. */ face: { x: number; y: number; size: number } }
export interface Candidate {
  id: CandidateId;
  title: string;
  /** What it is, and why it might fit, in one sentence for the Product Owner. */
  pitch: string;
  /** Lives in the band along the top edge (above the pinned document window), or is a taller sky object. */
  band: boolean;
  /** Top of the object (px from the screen's top). */
  top: number;
  draw(look: Look, reduced: boolean): Drawn;
}

/** The icon in its place on the object; empty (a dashed slot) while the launcher is being made, until the icon lands. */
function Mark({ look, size, x, y, dim }: { look: Look; size: number; x: number; y: number; dim?: boolean }): ReactNode {
  if (look.pending === true) return <rect x={x} y={y} width={size} height={size} rx={size * 0.26} fill="none" stroke={tokens(look.theme).strong} strokeWidth="1.5" strokeDasharray="3 3" />;
  return <FaceTile face={look.face} size={size} x={x} y={y} dim={dim === true} />;
}

const ghosty = (s: LauncherState): boolean => s === "none" || s === "unavailable";

// ---------------------------------------------------------------- A. the hanging tile

const tile: Candidate = {
  id: "tile",
  title: "Hanging tile (approved)",
  pitch: "The app icon itself, hung by two cords from the top edge. The most literal: what you will see in the Dock is what hangs here.",
  band: true,
  top: 4,
  draw(look) {
    const t = tokens(look.theme);
    const S = 34;
    const pw = plateWidth(look);
    const width = pw + 8 + S + 8;
    const tx = width - S - 8;
    const swing = look.state === "working" ? "lc-swing-wide" : look.state === "present" ? "lc-swing" : "";
    const lean = look.state === "attention" ? "rotate(9deg)" : undefined;
    return {
      width, height: 46, face: { x: tx, y: 9, size: S },
      node: (
        <g data-candidate="tile">
          <Plate x={0} y={12} w={pw} look={look} />
          <g className={`lc-art ${swing}`} style={{ transformOrigin: `${String(tx + S / 2)}px 0px`, transform: lean }}>
            <path d={`M${String(tx + 8)} 0V10M${String(tx + S - 8)} 0V10`} stroke={t.wood} strokeWidth="1.6" fill="none" strokeLinecap="round" />
            {ghosty(look.state) ? (
              <>
                <rect x={tx} y={9} width={S} height={S} rx="9" fill={t.ghost} stroke={t.strong} strokeWidth="1.8" strokeDasharray="4 3" />
                <g fill={t.strong}>{[[-5, -5], [5, -5], [-5, 5], [5, 5]].map(([dx, dy]) => <circle key={`${String(dx)}${String(dy)}`} cx={tx + S / 2 + dx!} cy={9 + S / 2 + dy!} r="2.2" />)}</g>
              </>
            ) : (
              <>
                <rect x={tx} y={12} width={S} height={S} rx="9" fill={t.shade} />
                <Mark look={look} size={S} x={tx} y={9} dim={look.state === "attention"} />
              </>
            )}
            {look.state === "attention" ? <Badge kind="attention" x={tx + 3} y={12} theme={look.theme} /> : null}
            {look.state === "unavailable" ? <Badge kind="unavailable" x={tx + S - 3} y={12} theme={look.theme} /> : null}
          </g>
        </g>
      ),
    };
  },
};

export const CANDIDATES: readonly Candidate[] = [tile];
export const candidateOf = (id: CandidateId): Candidate => CANDIDATES.find((c) => c.id === id)!;

/** The accessible name of the object: the state in words first (it begins with the visible words), then what pressing does. */
export function nameOf(look: Look, unavailable: Unavailable): string {
  const reasons: Record<Unavailable, string> = { platform: "this computer is not supported", session: "there is no graphical session", tool: "a needed tool is missing" };
  switch (look.state) {
    case "none": return "Make a launcher. Project launcher: none yet. Opens the creation interface.";
    case "present": return `${look.name}. Project launcher: present. Opens launcher management.`;
    case "attention": return `Needs attention: ${look.reason}. Project launcher. Opens launcher management.`;
    case "working": return "Working. Project launcher: an operation is under way.";
    case "unavailable": return `Launcher unavailable. Project launcher: unavailable, ${reasons[unavailable]}. Opens the reason.`;
  }
}
