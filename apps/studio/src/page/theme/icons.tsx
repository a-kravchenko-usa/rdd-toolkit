// Story v3.1/007: the three icons of the approved Sandbox, drawn in lines like the icon of "Stop Studio". Decoration only: the word beside each says what it is.
import type { ReactNode } from "react";
import type { Choice } from "../../shared/theme.js";

const RAYS = [0, 45, 90, 135, 180, 225, 270, 315];
const MOON = "M12.9 9.9A5.6 5.6 0 0 1 6.1 3.1a5.6 5.6 0 1 0 6.8 6.8Z";

function Line({ choice }: { choice: Choice }): ReactNode {
  if (choice === "light") return <><circle cx="8" cy="8" r="2.9" />{RAYS.map((a) => <path key={a} d="M8 1.5v1.5" transform={`rotate(${String(a)} 8 8)`} />)}</>;
  if (choice === "dark") return <path d={MOON} />;
  // the sun's own way: over the horizon, up and down again
  return <><path d="M1.6 11.2a6.4 6.4 0 0 1 4.3-6.1" strokeWidth="1.4" /><path d="M14.4 11.2a6.4 6.4 0 0 0-.7-2.9" strokeWidth="1.4" /><circle cx="10.4" cy="5.2" r="2.7" fill="currentColor" stroke="none" /><path d="M1.2 14h13.6" /></>;
}

export function ThemeIcon({ choice }: { choice: Choice }): ReactNode {
  return <svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><Line choice={choice} /></svg>;
}
