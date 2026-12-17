// Review 1 (Q-020): the real way back, twice, at any hour and season: as Studio draws it today and with the candidate colours. The contrast is measured live from the same values the drawing uses.
import { useMemo, useState, type CSSProperties } from "react";
import { BackSigns, Scene, approved, cornerLayout, paletteOf, pastelIsometric, seasons, skyAt, stillSurface, type Season, type SkyState, type Theme } from "../../../world.js";
import { WAY_BACK_HOVER, WAY_BACK_WORD_OPACITY, wayBackToneOf } from "./candidate/wayBack.js";

type Rgb = [number, number, number];
function rgbOf(value: string): Rgb {
  if (value.startsWith("#")) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16)) as Rgb;
  return (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number) as Rgb;
}
const linear = (c: number): number => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4);
const luminance = ([r, g, b]: Rgb): number => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const over = (top: Rgb, under: Rgb, alpha: number): Rgb => top.map((c, i) => c * alpha + under[i]! * (1 - alpha)) as Rgb;
const ratio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

interface Look { face: string; ink: string; wordOpacity: number; hover: number }
interface Measure { name: number; word: number; hovered: number }

const originalLook = (theme: Theme, sky: SkyState, season: Season): Look => {
  const P = paletteOf(theme, sky, season);
  return { face: P.tones[2]!.front, ink: P.label.plate, wordOpacity: 0.9, hover: 0.1 };
};
const correctedLook = (theme: Theme, sky: SkyState): Look => {
  const tone = wayBackToneOf(theme, sky);
  return { face: tone.face, ink: tone.ink, wordOpacity: WAY_BACK_WORD_OPACITY, hover: WAY_BACK_HOVER };
};

function measure(look: Look): Measure {
  const face = rgbOf(look.face);
  const ink = rgbOf(look.ink);
  const lit = over([255, 255, 255], face, look.hover);
  return { name: ratio(ink, face), word: ratio(over(ink, face, look.wordOpacity), face), hovered: Math.min(ratio(ink, lit), ratio(over(ink, lit, look.wordOpacity), lit)) };
}

const view = { width: 1280, height: 800 };
const planet = cornerLayout.planetOf(approved.layout, view);
const skyFor = (hour: number): SkyState => skyAt(hour, view, planet);
const themeFor = (sky: SkyState): Theme => (sky.daylight >= 0.5 ? "light" : "dark");

function lowest(look: (theme: Theme, sky: SkyState, season: Season) => Look): number {
  let worst = Infinity;
  for (const season of seasons) {
    for (let minute = 0; minute < 24 * 60; minute += 2) {
      const sky = skyFor(minute / 60);
      const m = measure(look(themeFor(sky), sky, season));
      worst = Math.min(worst, m.name, m.word, m.hovered);
    }
  }
  return worst;
}

// rounded down, so that 4.497 is never shown as a pass
const show = (value: number): string => `${(Math.floor(value * 100) / 100).toFixed(2)} : 1`;

function Readout({ label, value }: { label: string; value: number }) {
  const ok = value >= 4.5;
  return (
    <tr>
      <th scope="row" style={{ textAlign: "left", fontWeight: 500, padding: "3px 12px 3px 0" }}>{label}</th>
      <td style={{ fontVariantNumeric: "tabular-nums", padding: "3px 10px 3px 0" }}>{show(value)}</td>
      <td style={{ color: ok ? "#1c6b37" : "#a32020", fontWeight: 600 }}>{ok ? "passes" : "fails"}</td>
    </tr>
  );
}

function Sign({ title, corrected, sky, season, name, worst }: { title: string; corrected: boolean; sky: SkyState; season: Season; name: string; worst: number }) {
  const theme = themeFor(sky);
  const tone = wayBackToneOf(theme, sky);
  const look = corrected ? correctedLook(theme, sky) : originalLook(theme, sky, season);
  const m = measure(look);
  const crop = { x: 0, y: 560, width: 330, height: 200 };
  const vars = { "--wb-face": tone.face, "--wb-rim": tone.rim, "--wb-drop": tone.drop, "--wb-ink": tone.ink, "--wb-hover": WAY_BACK_HOVER } as CSSProperties;
  return (
    <section className="s1-card">
      <h3>{title}</h3>
      <svg viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} style={{ display: "block", width: "100%", height: "auto", borderRadius: 12 }}>
        <Scene
          skin={pastelIsometric}
          ctx={{ theme, season, sky, surface: 1, view, planet, params: approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId: null, openFileId: null }}
          interactive={false}
          surface={stillSurface}
          objectOf={() => undefined}
          roleOf={() => "folder"}
          onOpen={() => undefined}
          onHover={() => undefined}
        />
        <g className={corrected ? "s1-corrected" : undefined} style={vars}>
          <BackSigns ctx={{ theme, sky, season }} levels={[{ key: "review", az: 0, name, active: true }]} flip={1} viewHeight={view.height} disabled={false} onBack={() => undefined} />
        </g>
      </svg>
      <table style={{ marginTop: 10, borderCollapse: "collapse" }}>
        <tbody>
          <Readout label="Folder name, now" value={m.name} />
          <Readout label="The word BACK, now" value={m.word} />
          <Readout label="While hovered, now" value={m.hovered} />
          <Readout label="Lowest of all, 24 hours × 4 seasons" value={worst} />
        </tbody>
      </table>
    </section>
  );
}

const moments = [
  { label: "Noon", hour: 12 },
  { label: "Late afternoon", hour: 16.5 },
  { label: "Twilight", hour: 18.5 },
  { label: "Midnight", hour: 0 },
];

export function WayBackReview() {
  const [hour, setHour] = useState(12);
  const [season, setSeason] = useState<Season>("summer");
  const sky = useMemo(() => skyFor(hour), [hour]);
  const worstOriginal = useMemo(() => lowest(originalLook), []);
  const worstCorrected = useMemo(() => lowest((theme, s) => correctedLook(theme, s)), []);
  const clock = `${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;
  return (
    <div className="s1-page">
      <div className="s1-controls">
        {moments.map((moment) => <button key={moment.label} type="button" aria-pressed={hour === moment.hour} onClick={() => setHour(moment.hour)}>{moment.label}</button>)}
        <label>
          Time <output style={{ fontVariantNumeric: "tabular-nums", minWidth: "3.2em" }}>{clock}</output>
          <input type="range" min={0} max={23.9} step={0.1} value={hour} onChange={(event) => setHour(Number(event.target.value))} />
        </label>
        <label>
          Season
          <select value={season} onChange={(event) => setSeason(event.target.value as Season)}>
            {seasons.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <span className="s1-note">Studio is {themeFor(sky)} at this time.</span>
      </div>
      <div className="s1-cards">
        <Sign title="In Studio today" corrected={false} sky={sky} season={season} name="Fundamental" worst={worstOriginal} />
        <Sign title="Proposed" corrected sky={sky} season={season} name="Fundamental" worst={worstCorrected} />
      </div>
      <p className="s1-note">
        Both are Studio's own sign over Studio's own sky and ground. Hover a sign to see its hover state. Press Twilight to see why the problem is larger than the two
        ratios in Q-020: today the lettering fades from cream to plum while the face stays mid-green, so for a while they are the same lightness.
      </p>
    </div>
  );
}
