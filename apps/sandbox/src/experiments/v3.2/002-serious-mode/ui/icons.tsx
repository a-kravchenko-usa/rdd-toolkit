import type { ReactNode } from "react";

// Line icons drawn for this case: a 16 unit square, one stroke width, no fill. Decorative: the control that carries one has a name in words.

const PATHS = {
  knowledge: <><path d="M2.5 3.5h11M5.5 8h8M5.5 12.5h8" /><path d="M2.5 6v6.5h.8M2.5 8h.8" /></>,
  search: <><circle cx="7" cy="7" r="4.2" /><path d="m10.2 10.2 3.3 3.3" /></>,
  changes: <><path d="M4 2.5v5M1.5 5h5M9.5 12h5" /><path d="M12.5 2.5 3.5 13.5" /></>,
  sessions: <><path d="M2.5 3.5h11v7.5h-6L4.5 13.5V11h-2z" /><path d="M5.5 6h5M5.5 8.4h3" /></>,
  terminal: <><rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.2" /><path d="m4.5 6 2.2 2-2.2 2M8.5 10.2h3" /></>,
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
  split: <><rect x="2" y="3" width="12" height="10" rx="1" /><path d="M8 3v10" /></>,
  refresh: <><path d="M13 8a5 5 0 1 1-1.500-3.600" /><path d="M13.300 2v3h-3" /></>,
  save: <><path d="M2.500 2.500h9l2 2v9h-11z" /><path d="M5 2.500v3.500h5V2.500M5 13.500V9.500h6v4" /></>,
  chevron: <path d="m6 4 4 4-4 4" />,
  auto: <><circle cx="8" cy="8" r="5.600" /><path d="M8 2.400v11.200M8 5.200h3.900M8 8h5.600M8 10.800h3.900" /></>,
  power: <><path d="M8 2v5.500" /><path d="M4.700 4.300a5 5 0 1 0 6.600 0" /></>,
  launcher: <><rect x="2.200" y="2.200" width="11.600" height="11.600" rx="2.600" /><path d="M5.500 10.500 10.500 5.500M6.800 5.500h3.700v3.700" /></>,
  swap: <path d="M2.500 5.500h10M10 3l2.500 2.500L10 8M13.500 10.500h-10M6 8l-2.500 2.500L6 13" />,
  pencil: <><path d="m3 13 .600-2.800 7.200-7.200 2.200 2.200-7.200 7.200z" /><path d="m9.600 4.200 2.200 2.200" /></>,
  more: <path d="M3.500 8h.1M8 8h.1M12.500 8h.1" strokeWidth="2.200" />,
  warn: <><path d="M8 2.300 14.300 13.300H1.700z" /><path d="M8 6.500v3.200M8 11.400v.1" /></>,
  release: <><path d="M3 13.500V2.500h8.500L9.700 5.200l1.800 2.700H3" /></>,
  defect: <><path d="M5 6a3 3 0 0 1 6 0v3.500a3 3 0 0 1-6 0z" /><path d="M5 7.800H2.200M11 7.800h2.800M5.200 10.800l-2.200 1.700M10.800 10.800l2.200 1.700M5.200 4.800 3.500 3.200M10.800 4.800l1.700-1.600" /></>,
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }): ReactNode {
  return <svg className="sm-icon" aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.250" strokeLinecap="round" strokeLinejoin="round">{PATHS[name]}</svg>;
}
