import type { Mark } from "@rdd-toolkit/presentation/workbench";
import type { ReactNode } from "react";

// THE LINE ICONS OF THE WORKBENCH (Story v3.2/002; FR-011), drawn for it and for the approved case: a square of 16 units, one stroke width, no fill. Decorative: what a row or a control is, its name says
// in words. The marks of a stage's recorded state differ in shape, not by color alone.

const PATHS = {
  search: <><circle cx="7" cy="7" r="4.2" /><path d="m10.2 10.2 3.3 3.3" /></>,
  changes: <><path d="M4 2.5v5M1.5 5h5M9.5 12h5" /><path d="M12.5 2.5 3.5 13.5" /></>,
  sessions: <><path d="M2.5 3.5h11v7.5h-6L4.5 13.5V11h-2z" /><path d="M5.5 6h5M5.5 8.4h3" /></>,
  file: <><path d="M4 2h5l3 3v9H4z" /><path d="M9 2v3h3" /></>,
  inert: <path d="M4 2h5l3 3v9H4z" strokeDasharray="1.6 1.6" />,
  folder: <path d="M1.8 4h4.4l1.4 1.6h6.6v7H1.8z" />,
  open: <><path d="M1.8 12.6V4h4.4l1.4 1.6h5.6V7.4" /><path d="M1.8 12.6 3.9 7.4h10.6l-1.9 5.2z" /></>,
  version: <><path d="M8.2 2h5.3v5.3L7.4 13.5 2.1 8.2z" /><circle cx="10.8" cy="4.8" r=".9" /></>,
  super: <><path d="m8 2 6 3-6 3-6-3z" /><path d="m2 8 6 3 6-3M2 11l6 3 6-3" /></>,
  fix: <path d="M13.6 4.4a3.4 3.4 0 0 1-4.5 4l-4.6 4.8a1.4 1.4 0 0 1-2-2L7.300 6.600a3.4 3.4 0 0 1 4.2-4.400L9.600 4.200l.3 1.900 1.900.300z" />,
  issue: <><circle cx="8" cy="8" r="5.6" /><path d="M8 5v3.600M8 10.800v.1" /></>,
  blocker: <><path d="M5.500 2.300h5l3.200 3.200v5l-3.200 3.200h-5L2.300 10.500v-5z" /><path d="M5.400 8h5.200" /></>,
  plus: <path d="M8 3v10M3 8h10" />,
  refresh: <><path d="M13 8a5 5 0 1 1-1.500-3.600" /><path d="M13.300 2v3h-3" /></>,
  chevron: <path d="m6 4 4 4-4 4" />,
  pencil: <><path d="m3 13 .600-2.800 7.200-7.200 2.200 2.200-7.200 7.200z" /><path d="m9.600 4.200 2.200 2.200" /></>,
  more: <path d="M3.500 8h.1M8 8h.1M12.500 8h.1" strokeWidth="2.200" />,
  release: <><path d="M3 13.500V2.500h8.500L9.700 5.200l1.800 2.700H3" /></>,
  defect: <><path d="M5 6a3 3 0 0 1 6 0v3.500a3 3 0 0 1-6 0z" /><path d="M5 7.800H2.200M11 7.800h2.800M5.200 10.800l-2.200 1.700M10.800 10.800l2.200 1.700M5.200 4.800 3.500 3.200M10.800 4.800l1.700-1.600" /></>,
  launcher: <><rect x="2.200" y="2.200" width="11.600" height="11.600" rx="2.600" /><path d="M5.500 10.500 10.500 5.500M6.800 5.500h3.700v3.700" /></>,
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }): ReactNode {
  return <svg className="wb-icon" aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.250" strokeLinecap="round" strokeLinejoin="round">{PATHS[name]}</svg>;
}

export function StageMark({ mark, size = 12 }: { mark: Mark; size?: number }): ReactNode {
  return (
    <svg className="wb-mark" data-mark={mark} width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      {mark === "completed" ? <><circle className="f" cx="6" cy="6" r="5.500" /><path className="k" d="m3.600 6.200 1.700 1.700 3.100-3.600" /></>
      : mark === "progress" ? <><circle className="l" cx="6" cy="6" r="5" /><path className="f" d="M6 1a5 5 0 0 0 0 10z" /></>
      : mark === "awaiting" ? <><circle className="l" cx="6" cy="6" r="5" /><circle className="f" cx="6" cy="6" r="2.300" /></>
      : mark === "skipped" ? <><circle className="l" cx="6" cy="6" r="5" /><path className="l" d="M4 6h4" /></>
      : mark === "unknown" ? <><circle className="l" cx="6" cy="6" r="5" strokeDasharray="2 1.300" /><path className="l" d="M4.700 4.800a1.300 1.300 0 1 1 1.900 1.150c-.45.25-.6.400-.6.800" /><path className="l" d="M6 8.400v.1" /></>
      : <circle className="l" cx="6" cy="6" r="5" />}
    </svg>
  );
}
