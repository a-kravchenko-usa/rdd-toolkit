import type { ReactNode } from "react";
import type { Choice } from "./light.js";

// Story v3.1/007 Sandbox (mock only): the three icons, in two styles to choose from. Decoration only: the word beside each says what it is.

export type IconStyle = "line" | "colour";

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];
const MOON = "M12.9 9.9A5.6 5.6 0 0 1 6.1 3.1a5.6 5.6 0 1 0 6.8 6.8Z";

function Line({ choice }: { choice: Choice }): ReactNode {
  if (choice === "light") return <><circle cx="8" cy="8" r="2.9" />{RAYS.map((a) => <path key={a} d="M8 1.5v1.5" transform={`rotate(${String(a)} 8 8)`} />)}</>;
  if (choice === "dark") return <path d={MOON} />;
  // the sun's own way: over the horizon, up and down again
  return <><path d="M1.6 11.2a6.4 6.4 0 0 1 4.3-6.1" strokeWidth="1.4" /><path d="M14.4 11.2a6.4 6.4 0 0 0-.7-2.9" strokeWidth="1.4" /><circle cx="10.4" cy="5.2" r="2.7" fill="currentColor" stroke="none" /><path d="M1.2 14h13.6" /></>;
}

function Colour({ choice }: { choice: Choice }): ReactNode {
  if (choice === "light") return <><g stroke="#d98a1f">{RAYS.map((a) => <path key={a} d="M8 1.3v1.5" transform={`rotate(${String(a)} 8 8)`} />)}</g><circle cx="8" cy="8" r="3.4" fill="#ffd166" stroke="#d98a1f" strokeWidth="1.1" /></>;
  if (choice === "dark") return <path d={MOON} fill="#c8d2ff" stroke="#6a6fa8" strokeWidth="1.1" />;
  return (
    <>
      <path d="M1.6 11.2a6.4 6.4 0 0 1 4.3-6.1" strokeWidth="1.2" />
      <path d="M14.4 11.2a6.4 6.4 0 0 0-.7-2.9" strokeWidth="1.2" />
      <circle cx="10.4" cy="5.2" r="2.8" fill="#ffd166" stroke="#d98a1f" strokeWidth="1" />
      <path d="M1.2 14h13.6" stroke="#6f9d7e" strokeWidth="2" />
    </>
  );
}

export function ThemeIcon({ choice, look }: { choice: Choice; look: IconStyle }): ReactNode {
  return <svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{look === "line" ? <Line choice={choice} /> : <Colour choice={choice} />}</svg>;
}
