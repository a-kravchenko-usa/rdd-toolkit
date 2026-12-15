// The chosen search kite in the gallery: it folds and unfolds on the spot, and its opened form shows one of each thing a search can find.
// The words are a mock; the working form is the Story v2/011 case's.

import { useRef, useState } from "react";
import { measureText, useAnimator, type Theme } from "../../world.js";
import { sans } from "./paper.js";
import { FOUND_WORDS, MARK, ResultIcon, sailInk, type Found } from "./resultIcons.js";
import { CLOSING_MS, OPENING_MS, SquareSail, TALL, formOpacity } from "./squareSail.js";

const BOX = { x: 50, y: 84, w: 400, h: 400 * TALL };
const HOME = { x: 44, y: 190 };
const RESULTS: readonly { found: Found; name: string; path: string; snippet?: string }[] = [
  { found: "folder", name: "002-team-invites", path: "knowledge/ongoing/v2/stories/" },
  { found: "file", name: "invitations.md", path: "knowledge/fundamental/product/" },
  { found: "text", name: "01-spec.md", path: "knowledge/ongoing/v2/stories/002-team-invites/", snippet: "The invitation is sent by email and expires." },
];
const QUERY = "invit";

export function KiteDemo({ theme, zoom, fg }: { theme: Theme; zoom: number; fg: string }) {
  const animator = useAnimator();
  const [p, setP] = useState(1);
  const [slow, setSlow] = useState(false);
  const at = useRef(1);
  const goal = useRef(1);
  const toggle = () => {
    goal.current = goal.current === 1 ? 0 : 1;
    const from = at.current;
    const to = goal.current;
    animator.tween("kite-demo", (to === 1 ? OPENING_MS : CLOSING_MS) * Math.abs(to - from) * (slow ? 4 : 1), (raw) => {
      at.current = from + (to - from) * raw;
      setP(at.current);
    });
  };

  const dark = theme === "dark";
  const { ink, muted, line, field } = sailInk(theme);
  const paper = dark ? "#2e2f48" : "#fdf7ec";
  const word = goal.current === 1 ? "Fold" : "Unfold";
  const text = (x: number, y: number, size: number, content: string, fill: string, weight = 500, anchor: "start" | "middle" | "end" = "start") => (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontFamily={sans} fontSize={size} fontWeight={weight} fill={fill}>{content}</text>
  );
  /** A line of text with the letters that matched marked behind. */
  const marked = (x: number, y: number, size: number, content: string, fill: string, weight: number) => {
    const from = content.toLowerCase().indexOf(QUERY);
    const width = (part: string) => measureText(part, size, weight, sans);
    return (
      <g>
        {from < 0 ? null : <rect data-mark="1" x={x + width(content.slice(0, from))} y={y - size * 0.62} width={width(content.slice(from, from + QUERY.length))} height={size * 1.24} rx="2" fill={MARK} />}
        {text(x, y, size, content, fill, weight)}
      </g>
    );
  };
  const chip = (x: number, w: number, label: string, pressed: boolean, onPress: () => void) => (
    <g role="button" tabIndex={0} aria-label={label} aria-pressed={pressed} style={{ cursor: "pointer" }} onClick={onPress} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPress(); } }}>
      <rect x={x} y="0" width={w} height="26" rx="13" fill={pressed ? ink : paper} stroke={dark ? "#cfa781" : "#a57f59"} strokeWidth="1.4" />
      {text(x + w / 2, 13.5, 12.5, label, pressed ? paper : ink, 800, "middle")}
    </g>
  );

  const left = BOX.x + 36;
  const right = BOX.x + BOX.w - 36;
  let top = BOX.y + 186;
  const rows = RESULTS.map((r) => {
    const y = top;
    top += r.snippet === undefined ? 56 : 76;
    return (
      <g key={r.name} data-row={r.found}>
        <path d={`M${left} ${y}H${right}`} stroke={line} strokeWidth="1" />
        <ResultIcon found={r.found} x={left} y={y + 9} />
        {marked(left + 34, y + 16, 13, r.name, ink, 800)}
        {text(right, y + 16, 9.5, FOUND_WORDS[r.found].toUpperCase(), muted, 800, "end")}
        {text(left + 34, y + 34, 11, r.path, muted)}
        {r.snippet === undefined ? null : marked(left + 34, y + 55, 12, r.snippet, ink, 500)}
      </g>
    );
  });

  const width = 560;
  const height = BOX.y + BOX.h + 160;
  return (
    <section aria-label="The search kite, folded and opened">
      <svg width="100%" viewBox={`0 0 ${width} ${height}`} style={{ display: "block", maxWidth: width * zoom * 0.85 }}>
        <text x={24} y={28} fontSize="16" fontWeight="700" fill={fg}>Search kite: the chosen square sail</text>
        <g data-sail={p.toFixed(2)} transform="translate(12 36)">
          <g role="button" tabIndex={0} aria-label={`${word} the kite`} style={{ cursor: "pointer", outline: "none" }} onClick={toggle} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } }}>
            <SquareSail p={p} home={HOME} box={BOX} theme={theme} />
          </g>
          <g opacity={formOpacity(p)} style={{ pointerEvents: p === 1 ? "auto" : "none" }}>
            <rect x={BOX.x + 34} y={BOX.y + 62} width={BOX.w - 68} height="36" rx="18" fill={field} stroke={line} strokeWidth="1.5" />
            {text(BOX.x + 50, BOX.y + 80, 14, QUERY, ink)}
            <path d={`M${BOX.x + 84} ${BOX.y + 72}v16`} stroke={ink} strokeWidth="1.4" />
            <rect x={left} y={BOX.y + 122} width="13" height="13" rx="3" fill={ink} />
            <path d={`M${left + 3} ${BOX.y + 128.5}l2.6 3l4.6 -6`} fill="none" stroke={paper} strokeWidth="1.8" strokeLinecap="round" />
            {text(left + 20, BOX.y + 129, 12.5, "Also search inside Markdown documents", ink)}
            {text(left, BOX.y + 160, 12.5, "3 results", ink, 800)}
            {rows}
          </g>
          <g transform="translate(262 2)">
            {chip(0, 88, word, false, toggle)}
            {chip(96, 92, "Slow (4×)", slow, () => setSlow(!slow))}
          </g>
        </g>
      </svg>
    </section>
  );
}
