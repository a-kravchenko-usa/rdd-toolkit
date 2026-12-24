import { useState, type CSSProperties } from "react";
import { defaultParams, planetOf, type Placed, type SceneContext } from "./foundation.js";
import { SEVERAL, STATES, TWELVE, TWO, lookOf, wordsOf, type Case } from "./mock.js";
import { VARIANTS, type Variant, type VariantId } from "./variants.js";

// Story v3.1/005 Sandbox, first round: variants A, B and C of the building, side by side and in every state of FR-032. REJECTED by the Product Owner on 2026-12-23; the chosen shape is in `building.tsx`.

type Theme = "light" | "dark";

const PAGE = { width: 1440, height: 900 };
const FLAT = planetOf(defaultParams, PAGE);
const INK: Record<Theme, string> = { light: "#3d405b", dark: "#ece4f2" };
const SKY: Record<Theme, string> = { light: "#f6ddd4", dark: "#2a2740" };
const GROUND: Record<Theme, string> = { light: "#a9d597", dark: "#46604f" };

/** One building on a strip of ground, at the angle most of the city's buildings have. */
function Stand({ variant, item, theme, lit, width, height, angle }: { variant: Variant; item: Case; theme: Theme; lit: boolean; width: number; height: number; angle: number }) {
  const look = lookOf(item.story);
  // drawn a little smaller than in the city, so that twelve parts fit
  const room = { width: 326, height: 326 };
  const base = { x: 34, y: room.height - 112 };
  const b: Placed = { id: item.id, kind: "folder", index: 0, name: item.id, docs: 9, empty: false, alpha: 0, behind: false, angle, length: 250, thickness: 46, scale: 1, opacity: 1, base, tip: { x: base.x + 100, y: base.y - 100 } };
  const ctx: SceneContext = {
    theme, view: PAGE, planet: { cx: base.x - FLAT.r * Math.cos(angle), cy: base.y - FLAT.r * Math.sin(angle), r: FLAT.r }, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0,
    buildings: [], gaps: [], selectedId: lit ? b.id : null, openFileId: null,
  };
  const across = angle + Math.PI / 2;
  const far = 400;
  const edge = [[-1, 0], [1, 0], [1, -1], [-1, -1]].map(([s, d]) => `${base.x + Math.cos(across) * far * s! + Math.cos(angle) * far * d!},${base.y + Math.sin(across) * far * s! + Math.sin(angle) * far * d!}`).join(" ");
  return (
    <figure style={{ margin: 0, background: SKY[theme], color: INK[theme], borderRadius: 10, overflow: "hidden", width }}>
      <svg width={width} height={height} viewBox={`0 0 ${room.width} ${room.height}`} role="img" aria-label={wordsOf(look)} style={{ display: "block" }}>
        <polygon points={edge} fill={GROUND[theme]} />
        {variant.draw(b, ctx, look)}
      </svg>
      <figcaption style={{ padding: "7px 10px 9px", fontSize: 12, lineHeight: 1.35, minHeight: 64, boxSizing: "border-box" }}>{wordsOf(look)}</figcaption>
    </figure>
  );
}

const THEMES: readonly { theme: Theme; name: string }[] = [{ theme: "light", name: "Day" }, { theme: "dark", name: "Night" }];

function Compare({ lit }: { lit: boolean }) {
  const cell = 222;
  return (
    <>
      {[TWO, TWELVE, SEVERAL].map((item) => (
        <section key={item.id} data-case={item.id}>
          <h2 style={heading}>{item.title}</h2>
          <div style={{ display: "flex", gap: 28 }}>
            {THEMES.map(({ theme, name }) => (
              <div key={theme}>
                <div style={{ fontWeight: 600, margin: "0 0 6px", opacity: 0.7 }}>{name}</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {VARIANTS.map((variant) => (
                    <div key={variant.id}>
                      <Stand variant={variant} item={item} theme={theme} lit={lit} width={cell} height={222} angle={-0.42} />
                      <div style={{ textAlign: "center", fontWeight: 700, padding: "5px 0" }}>{variant.id}. {variant.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function AllStates({ variant, lit }: { variant: Variant; lit: boolean }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, 440px)", gap: "18px 24px", paddingTop: 14 }}>
      {STATES.map((item) => (
        <section key={item.id} data-case={item.id}>
          <h2 style={{ ...heading, margin: "0 0 6px" }}>{item.title}</h2>
          <div style={{ display: "flex", gap: 6 }}>{THEMES.map(({ theme }) => <Stand key={theme} variant={variant} item={item} theme={theme} lit={lit} width={216} height={222} angle={-0.42} />)}</div>
        </section>
      ))}
    </div>
  );
}

const heading: CSSProperties = { fontSize: 17, margin: "20px 0 8px" };
const button = (on: boolean): CSSProperties => ({ font: "inherit", padding: "4px 11px", borderRadius: 7, border: "1px solid #b9b0a8", background: on ? "#3d405b" : "#fff", color: on ? "#fff" : "#3d405b", cursor: "pointer" });

/** The three variants of the first round, none of which was chosen: kept to be looked at, not to be built. */
export function Rejected() {
  const [shown, setShown] = useState<VariantId | undefined>(undefined);
  const variant = VARIANTS.find((one) => one.id === shown);
  return (
    <>
      <p style={{ margin: "6px 0 10px", maxWidth: 900 }}>Rejected on 2026-12-23. {VARIANTS.map((one) => `${one.id}: ${one.idea.toLowerCase()}`).join(". ")}.</p>
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" aria-pressed={shown === undefined} style={button(shown === undefined)} onClick={() => setShown(undefined)}>Side by side</button>
        {VARIANTS.map((one) => <button key={one.id} type="button" aria-pressed={one.id === shown} style={button(one.id === shown)} onClick={() => setShown(one.id)}>{one.id}. {one.name}, every state</button>)}
      </div>
      {variant === undefined ? <Compare lit={false} /> : <AllStates variant={variant} lit={false} />}
    </>
  );
}
