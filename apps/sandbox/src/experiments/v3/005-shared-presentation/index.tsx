// Story v3/005, Sandbox S1: the Product Owner's review of four things and nothing else. See `knowledge/ongoing/v3/stories/005-*/02b-sandbox-notes.md`.
// `candidate/` holds the package-ready modules that M10 moves into `@rdd-toolkit/presentation`; everything beside it is review furniture.
import { useEffect, useState } from "react";
import type { ExperimentMeta } from "../../../shell/types.js";
import { seasons, type Season } from "../../../world.js";
import { Region } from "./candidate/region.js";
import { ContainedWorld } from "./containedWorld.js";
import { FramesReview } from "./framesReview.js";
import { WayBackReview } from "./wayBackReview.js";
import "./review.css";

export const meta: ExperimentMeta = { title: "v3/005 Shared presentation, Sandbox S1", description: "way-back contrast, non-drag window controls, optional carousel control, contained world" };

function CarouselReview() {
  const [on, setOn] = useState(true);
  return (
    <div className="s1-stage">
      <div className="s1-controls s1-bar">
        <button type="button" aria-pressed={!on} onClick={() => setOn(false)}>Studio (default: off)</button>
        <button type="button" aria-pressed={on} onClick={() => setOn(true)}>Website that turns it on</button>
        <span className="s1-note">Bottom right: one press, one entry. Keep pressing › to the end of Ongoing and it offers the journey to Fundamental; ‹ at the start of Fundamental offers the way home. Inside a folder there is no journey.</span>
      </div>
      <Region label="World with the optional carousel control" style={{ flex: 1, minHeight: 0 }}>
        {(region, host) => <ContainedWorld region={region} host={host} hour={12} season="summer" carousel={on} fitted />}
      </Region>
    </div>
  );
}

const sizes = [
  { label: "320", width: 320, height: 568 },
  { label: "640", width: 640, height: 520 },
  { label: "960", width: 960, height: 600 },
];

function ContainedReview() {
  const [size, setSize] = useState({ width: 320, height: 568 });
  const [fitted, setFitted] = useState(true);
  const [large, setLarge] = useState(false);
  const [hour, setHour] = useState(12);
  const [season, setSeason] = useState<Season>("summer");
  useEffect(() => {
    if (!large) return;
    const root = document.documentElement;
    root.style.fontSize = "200%";
    return () => { root.style.fontSize = ""; };
  }, [large]);
  return (
    <div className="s1-stage s1-scroll">
      <div className="s1-controls s1-bar">
        {sizes.map((preset) => <button key={preset.label} type="button" aria-pressed={size.width === preset.width} onClick={() => setSize({ width: preset.width, height: preset.height })}>{preset.label} px</button>)}
        <label>
          Width <output>{size.width}</output>
          <input type="range" min={320} max={1200} step={10} value={size.width} onChange={(event) => setSize({ ...size, width: Number(event.target.value) })} />
        </label>
        <label><input type="checkbox" checked={large} onChange={(event) => setLarge(event.target.checked)} /> Text at 200 %</label>
        <label>
          Time <input type="range" min={0} max={23.5} step={0.5} value={hour} onChange={(event) => setHour(Number(event.target.value))} />
        </label>
        <label>
          Season
          <select value={season} onChange={(event) => setSeason(event.target.value as Season)}>
            {seasons.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <span className="s1-divider" aria-hidden />
        <button type="button" aria-pressed={fitted} onClick={() => setFitted(true)}>Proposed</button>
        <button type="button" aria-pressed={!fitted} onClick={() => setFitted(false)}>Without the proposal</button>
      </div>
      <div className="s1-host">
        <p className="s1-note">The frame below stands for a place on someone else's web page. Enter a building, come back by the sign, open a document. Only below 640 px does the proposal change anything: it scales the picture as one, and the buttons, the sign and the windows keep their size.</p>
        <Region label="World in a contained region" style={{ width: size.width, height: size.height, flex: "none", borderRadius: 16, outline: "1px solid rgba(0,0,0,0.18)" }}>
          {(region, host) => <ContainedWorld region={region} host={host} hour={hour} season={season} carousel fitted={fitted} />}
        </Region>
        <p className="s1-note">Text of the surrounding page continues here. Nothing of the world is drawn outside its frame.</p>
      </div>
    </div>
  );
}

const tabs = [
  { id: "way-back", label: "1. Way-back colours", View: WayBackReview },
  { id: "frames", label: "2. Move and resize", View: FramesReview },
  { id: "carousel", label: "3. Carousel control", View: CarouselReview },
  { id: "contained", label: "4. World in a container", View: ContainedReview },
];

export default function SharedPresentationSandbox() {
  const [at, setAt] = useState("way-back");
  const current = tabs.find((tab) => tab.id === at) ?? tabs[0]!;
  return (
    <div className="s1-root">
      <nav className="s1-tabs" aria-label="Sandbox S1 review">
        {tabs.map((tab) => <button key={tab.id} type="button" aria-current={tab.id === current.id ? "page" : undefined} onClick={() => setAt(tab.id)}>{tab.label}</button>)}
      </nav>
      <current.View />
    </div>
  );
}
