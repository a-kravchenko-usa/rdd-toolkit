import type { ReactNode } from "react";
import type { Placed } from "../layout/geometry.js";
import type { SceneContext } from "../look/skin.js";
import { mixValue, readable } from "../look/mix.js";
import { paletteOf } from "../look/pastel/palette.js";
import { foreshortening, kitOf, reducedMotion } from "../primitives/kit.js";
import { measureText, onPlate } from "../primitives/text.js";
import { H, W, WORD, X0, sans, stamp } from "./paper.js";
import { acceptanceOf, checklistRows, type BlockerState, type StoryStages } from "./states.js";

// THE RECORDS OF A STORY AND OF A VERSION (Story v2/011, FR-027), flat documents on stays:
//
//   03-tasks.md               a checklist station seen face on: one column for each parent slice, its box above its line. More than fifteen slices merge into the last column.
//   03-implementation-log.md  the journal lying open, two written pages with a ribbon and a pencil.
//   04-reconcile.md           a certificate led by a large seal: stamped and ticked only when the Story is accepted, an open ring while approval is awaited, otherwise an empty
//                             dashed place, which claims nothing.
//   ISSUES.md                 a notice board whose pinned notes follow the count, with a counter; a registry that cannot be read shows a dash, never zero.
//   RELEASE-BLOCKERS.md       a beacon beside the file name: its lamp breathes red while blockers are open, with their number when it is known exactly; dark when none is open
//                             (never green: an empty registry is no release approval); a dashed ring when nothing is known.
// ---- the checklist station -----------------------------------------------------------------------------------------------------------

/** `slices`: the parent slices in order (true = done); with `undefined` there is no information and no column at all. */
export function tasksStation(b: Placed, ctx: SceneContext, slices: readonly boolean[] | undefined): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const green = night && !lit ? "#7fc59a" : "#4a9a78";
  const yellow = { front: dim("#f2b134"), top: dim("#ffd56a"), side: dim("#c98a12") };
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  const top = -H / 2;

  // above fifteen slices the last column stands for the rest, as in the foundation
  const columns = slices === undefined ? undefined : checklistRows(slices);
  const inner = { x0: X0 + 7, x1: X0 + W - 7 };
  const step = columns === undefined ? 0 : (inner.x1 - inner.x0 - 6) / columns.length;
  const size = Math.min(10, step - 1.6);

  const face = (
    <g>
      {columns === undefined
        ? stamp("unreadable", X0 + W / 2, -5, "NOT RECORDED", WORD.unrecorded[night && !lit ? 1 : 0], paper, { dashed: true })
        : columns.map((done, i) => {
          const x = inner.x0 + 3 + i * step + (step - size) / 2;
          return (
            <g key={i} data-row={i} data-done={done ? "1" : "0"}>
              <rect x={x} y={top + 11} width={size} height={size} rx={size * 0.2} fill={done ? green : "none"} stroke={done ? green : line} strokeWidth="1" />
              {done ? <path d={`M${x + size * 0.22} ${top + 11 + size * 0.52}l${size * 0.2} ${size * 0.22}l${size * 0.36} ${-size * 0.42}`} fill="none" stroke={night && !lit ? "#2a2740" : "#fff"} strokeWidth={Math.max(1, size * 0.16)} strokeLinecap="round" strokeLinejoin="round" /> : null}
              <path d={`M${x + size / 2} ${top + 25}v13`} stroke={done ? green : line} strokeWidth={Math.min(3, size * 0.4)} strokeLinecap="round" />
            </g>
          );
        })}
      <text x={X0 + W / 2} y={-top - 13} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="10" fontWeight="800" style={{ fill: ink, ...onPlate(sheet.front, ink) }}>{b.name}</text>
    </g>
  );

  return (
    <g transform={k.tf} data-tasks="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={W + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + W, y0: top, y1: -top, z1: 1.5, tone: yellow })}
      {k.box({ x0: inner.x0, x1: inner.x1, y0: top + 6, y1: -top - 6, z1: 1.5, tone: sheet, decor: face })}
      <circle cx={X0 + W} cy="0" r="6" fill={yellow.front} />
    </g>
  );
}

// ---- the journal ----------------------------------------------------------------------------------------------------------------------

const JOURNAL_NAME_SIZE = 10;

export function implementationJournal(b: Placed, ctx: SceneContext): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const cover = { front: dim("#b75a40"), top: dim("#cf7658"), side: dim("#8f412c") };
  const nameInk = night && !lit ? "#f3e6dc" : "#fff";
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  // the name is never cut: the book gets wider when the name needs it
  const width = Math.max(W, Math.ceil(measureText(b.name, JOURNAL_NAME_SIZE, 800, sans)) + 24);
  const end = X0 + width;
  const middle = X0 + width / 2;
  const top = -H / 2;

  const stroke = (d: string, colour: string, w: number, opacity = 1) => <path d={d} fill="none" stroke={colour} strokeWidth={w} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" />;
  const written = (x0: number, x1: number) => stroke(Array.from({ length: 5 }, (_, i) => `M${x0} ${top + 11 + i * 6.5}H${x1 - (i % 2 === 0 ? 0 : 8) - (i % 3 === 2 ? 6 : 0)}`).join(""), ink, 1.1, 0.45);
  const flat = (tone: typeof sheet, x0: number, x1: number, y0: number, y1: number, decor?: ReactNode) => k.box({ x0, x1, y0, y1, z1: 1.5, tone, decor });
  const pencil = { x0: end - 34, y0: -top - 22, x1: end - 13, y1: top + 16 };

  return (
    <g transform={k.tf} data-journal="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {flat(cover, X0, end, top, -top)}
      {flat(sheet, X0 + 4, middle - 0.6, top + 4, -top - 16, written(X0 + 10, middle - 7))}
      {flat(sheet, middle + 0.6, end - 4, top + 4, -top - 16, written(middle + 7, end - 10))}
      {stroke(`M${middle} ${top + 3}V${-top - 16}`, cover.side, 2)}
      <path d={`M${middle - 2.6} ${-top - 17}h5.2v13l-2.6 -3l-2.6 3z`} fill={dim("#d9604a")} />
      {stroke(`M${pencil.x0} ${pencil.y0}L${pencil.x1} ${pencil.y1}`, dim("#e8b843"), 3.4)}
      {stroke(`M${pencil.x1} ${pencil.y1}l${(pencil.x1 - pencil.x0) * 0.12} ${(pencil.y1 - pencil.y0) * 0.12}`, ink, 2)}
      <text x={middle} y={-top - 8.5} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={JOURNAL_NAME_SIZE} fontWeight="800" fill={nameInk} style={onPlate(cover.front, nameInk)}>{b.name}</text>
    </g>
  );
}

// ---- the certificate ------------------------------------------------------------------------------------------------------------------

/** The sheet is as wide as the seal and the name need. */
const CERTIFICATE_WIDTH = W + 28;

export function acceptanceCertificate(b: Placed, ctx: SceneContext, stages: StoryStages | undefined): ReactNode {
  const acceptance = acceptanceOf(stages);
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const gold = { front: dim("#e9b44c"), top: dim("#ffd77a") };
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  const green = night && !lit ? "#7fc59a" : "#4a9a78";
  const red = dim("#d9604a");
  const grey = night && !lit ? "#aaa2c0" : "#9d96ac";
  const top = -H / 2;
  const at = { x: X0 + 24, y: -3, r: 17 };

  const stroke = (d: string, colour: string, width: number, opacity = 1) => <path d={d} fill="none" stroke={colour} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" strokeLinejoin="round" />;

  const face = (
    <g>
      <rect x={X0 + 3} y={top + 3} width={CERTIFICATE_WIDTH - 6} height={H - 6} fill="none" stroke={gold.front} strokeWidth="1.2" />
      {acceptance === "none" ? null : (
        <g fill={acceptance === "accepted" ? red : grey}>
          <path d={`M${at.x - 5} 4l-4 22l4 -2l3 3l3 -22z`} />
          <path d={`M${at.x + 5} 4l4 22l-4 -2l-3 3l-3 -22z`} />
        </g>
      )}
      <g data-seal={acceptance}>
        {acceptance === "accepted" ? (
          <>
            <circle cx={at.x} cy={at.y} r={at.r} fill={gold.front} />
            <circle cx={at.x} cy={at.y} r={at.r * 0.72} fill="none" stroke={gold.top} strokeWidth="1" strokeDasharray="2 2" />
            {stroke(`M${at.x - at.r * 0.4} ${at.y + at.r * 0.02}l${at.r * 0.28} ${at.r * 0.3}l${at.r * 0.52} ${-at.r * 0.6}`, green, at.r * 0.22)}
          </>
        ) : acceptance === "pending" ? (
          <circle cx={at.x} cy={at.y} r={at.r - 1} fill="none" stroke={gold.front} strokeWidth="2.2" />
        ) : (
          <circle cx={at.x} cy={at.y} r={at.r - 1} fill="none" stroke={grey} strokeWidth="1.2" strokeDasharray="3 2.4" />
        )}
      </g>
      <text x={X0 + 48} y={-5} dominantBaseline="central" fontFamily={sans} fontSize="9.5" fontWeight="800" style={{ fill: ink, ...onPlate(sheet.front, ink) }}>{b.name}</text>
      {stroke(`M${X0 + 48} 8h60M${X0 + 48} 15h40`, ink, 1.2, 0.35)}
    </g>
  );

  return (
    <g transform={k.tf} data-certificate="1">
      {lit ? <rect x={X0 - 7} y={top - 7} width={CERTIFICATE_WIDTH + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + CERTIFICATE_WIDTH, y0: top, y1: -top, z1: 1.5, tone: sheet, decor: face })}
    </g>
  );
}

// ---- the Issues board -----------------------------------------------------------------------------------------------------------------

const NOTES = ["#fbf2e8", "#e5705b", "#e8b843", "#7fb4e0", "#6fbf9b", "#f59d90"];
/** The most notes the cork holds; the counter says how many there really are. */
const SHOWN = 6;

/** `open`: the recorded open count; `undefined` when there is none to show, drawn as a dash and never as zero. */
export function noticeBoard(b: Placed, ctx: SceneContext, open: number | undefined): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const toward = (colour: string, amount: number): string => (night && !lit ? (mixValue(colour, "#2a2740", amount) as string) : colour);
  const dim = (colour: string): string => toward(colour, 0.4);
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const wood = { front: dim("#d9a86e"), top: dim("#efc78e"), side: dim("#b3803f") };
  const cork = { front: toward("#e3c597", 0.68), top: toward("#efd7b0", 0.68), side: toward("#bfa06f", 0.68) };
  const screen = { front: dim("#3d405b"), top: dim("#5b5f87"), side: dim("#2f3253") };
  const boardInk = readable(ink, wood.front, 4.5);
  const figure = open === undefined ? "–" : String(open);
  const countInk = open === undefined ? "#cfcbe0" : open === 0 ? "#92d9b8" : "#ffd56a";
  const top = -H / 2;

  const notes = (
    <g>
      {Array.from({ length: Math.min(open ?? 0, SHOWN) }, (_, i) => {
        const x = X0 + 10 + (i % 3) * 23;
        const y = top + 9 + Math.floor(i / 3) * 16;
        return (
          <g key={i} data-notice={i} transform={`rotate(${String([-4, 3, -2, 4, -3, 2][i])} ${String(x + 8.5)} ${String(y + 6.5)})`}>
            <rect x={x} y={y} width="17" height="13" fill={dim(NOTES[i]!)} />
            <path d={`M${x + 3} ${y + 6}h11M${x + 3} ${y + 9.5}h8`} stroke="#3d405b" strokeWidth="0.9" strokeOpacity="0.45" strokeLinecap="round" />
            <circle cx={x + 8.5} cy={y + 2.6} r="1.8" fill={dim("#d9604a")} />
          </g>
        );
      })}
    </g>
  );
  const counter = (
    <text data-count={figure} x={X0 + W - 16} y={-10} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize={figure.length > 1 ? 13 : 17} fontWeight="800"
      fill={countInk} style={onPlate(screen.front, countInk)}>{figure}</text>
  );

  return (
    <g transform={k.tf} data-notice-board={open === undefined ? "unknown" : String(open)}>
      {lit ? <rect x={X0 - 7} y={top - 7} width={W + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + W, y0: top, y1: -top, z1: 1.5, tone: wood })}
      {k.box({ x0: X0 + 5, x1: X0 + W - 31, y0: top + 5, y1: -top - 16, z1: 1.5, tone: cork, decor: notes })}
      {k.box({ x0: X0 + W - 27, x1: X0 + W - 5, y0: top + 5, y1: -top - 16, z1: 1.5, tone: screen, decor: counter })}
      <text x={X0 + W / 2} y={-top - 9} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="10" fontWeight="800" style={{ fill: boardInk, ...onPlate(wood.front, boardInk) }}>{b.name}</text>
    </g>
  );
}

// ---- the Release Blockers beacon ------------------------------------------------------------------------------------------------------

const BLOCKERS_NAME_SIZE = 9.5;
const WORD_SIZE = 8.5;
/** Where the words begin: clear of the lamp and of its rays, which reach 20 either side of its middle. */
const LAMP = 23;
const TEXT = 52;

/** `count`: the number of open blockers, given only when the records state it exactly. */
export function warningBeacon(b: Placed, ctx: SceneContext, state: BlockerState, count?: number): ReactNode {
  const P = paletteOf(ctx.theme, ctx.sky, ctx.season);
  const k = kitOf(b, foreshortening(b, ctx));
  const lit = ctx.selectedId === b.id || ctx.openFileId === b.id;
  const night = ctx.theme === "dark";
  const dim = (colour: string): string => (night && !lit ? (mixValue(colour, "#2a2740", 0.4) as string) : colour);
  const paper = lit ? P.screen.lit : night ? P.screen.unlit : "#fffaf5";
  const ink = lit ? readable(P.screen.textLit, P.screen.lit) : night ? readable(P.screen.textUnlit, P.screen.unlit) : "#3d405b";
  const line = night && !lit ? "#6d6890" : "#c9b8b4";
  const sheet = { front: paper, top: dim("#f3e6d3"), side: dim("#cfbfae") };
  const red = night && !lit ? "#f48b78" : "#d9503a";
  const grey = night && !lit ? "#aaa2c0" : "#8a7f8e";
  const open = state === "open";
  const unknown = state === "unknown";
  const wordInk = readable((open ? WORD.alarm : WORD.unrecorded)[night && !lit ? 1 : 0], paper, 4.5);
  const words = open ? (count === undefined ? "OPEN BLOCKERS" : `${String(count)} OPEN BLOCKER${count === 1 ? "" : "S"}`) : unknown ? "not recorded" : "none open";
  // nothing is cut: the sheet gets wider when the name or the words need it
  const width = Math.max(W, TEXT + 8 + Math.ceil(Math.max(measureText(b.name, BLOCKERS_NAME_SIZE, 800, sans), measureText(words, WORD_SIZE, 800, sans))));
  const top = -H / 2;
  const x = X0 + LAMP;

  const face = (
    <g>
      {!open ? null : (
        <circle cx={x} cy={-2} r="19" fill={red} opacity="0.22">
          {ctx.still === true || reducedMotion() ? null : <animate attributeName="opacity" values="0.3;0.06;0.3" dur="1.8s" repeatCount="indefinite" />}
        </circle>
      )}
      {open ? <path data-rays="1" d={`M${x} -24v5M${x - 17} -17l4 4M${x + 17} -17l-4 4M${x - 20} -2h5M${x + 20} -2h-5`} fill="none" stroke={red} strokeWidth="2" strokeLinecap="round" /> : null}
      <rect x={x - 11} y={9} width="22" height="6" rx="2" fill={dim("#5b5f87")} />
      <path d={`M${x - 9} 9V-2a9 9 0 0 1 18 0V9Z`} fill={open ? red : unknown ? "none" : dim("#6c6882")} stroke={unknown ? grey : "none"} strokeWidth="1.4" strokeDasharray={unknown ? "3 2.4" : undefined} />
      {unknown
        ? <text x={x} y={2} textAnchor="middle" dominantBaseline="central" fontFamily={sans} fontSize="10" fontWeight="800" style={{ fill: grey, ...onPlate(sheet.front, grey) }}>?</text>
        : <circle cx={x - 3.5} cy={-4} r="2.2" fill="#fff" opacity={open ? 0.75 : 0.3} />}
      <text data-name="1" x={X0 + TEXT} y={-6} dominantBaseline="central" fontFamily={sans} fontSize={BLOCKERS_NAME_SIZE} fontWeight="800" style={{ fill: ink, ...onPlate(sheet.front, ink) }}>{b.name}</text>
      <text data-words="1" x={X0 + TEXT} y={9} dominantBaseline="central" fontFamily={sans} fontSize={WORD_SIZE} fontWeight="800" style={{ fill: wordInk, ...onPlate(sheet.front, wordInk) }}>{words}</text>
    </g>
  );

  return (
    <g transform={k.tf} data-beacon={state}>
      {lit ? <rect x={X0 - 7} y={top - 7} width={width + 14} height={H + 14} rx="6" fill={P.screen.halo} opacity="0.3" /> : null}
      <path d={`M0 -18H${X0}M0 18H${X0}`} stroke={line} strokeWidth="3" strokeLinecap="round" />
      {k.box({ x0: X0, x1: X0 + width, y0: top, y1: -top, z1: 1.5, tone: sheet, decor: face })}
    </g>
  );
}
