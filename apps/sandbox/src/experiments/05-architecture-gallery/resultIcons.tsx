// The three things a search can find, told in the world's own shapes: a folder is a building, a file is a billboard, and words found inside
// a file are that billboard with a line of its text marked.

import type { ReactNode } from "react";

export type Found = "folder" | "file" | "text";
export const FOUND_WORDS: Readonly<Record<Found, string>> = { folder: "folder", file: "file", text: "text in file" };
/** The colour behind the letters that matched. */
export const MARK = "rgba(224, 174, 76, 0.45)";

/** What is written on the sail: its ink, its quieter ink, its rules and the field's fill. */
export const sailInk = (theme: "light" | "dark") => (theme === "dark"
  ? { ink: "#f3e6dc", muted: "#a9a2bd", line: "#4a4670", field: "#3b3758" }
  : { ink: "#3d405b", muted: "#8a7680", line: "#e2cfc2", field: "#fffaf5" });

export function ResultIcon({ found, x, y }: { found: Found; x?: number; y?: number }): ReactNode {
  return (
    <svg x={x} y={y} width="24" height="26" viewBox="0 0 24 26" aria-hidden data-found={found} style={{ display: "block", flex: "none" }}>
      {found === "folder" ? (
        <g>
          <path d="M16 6l5 -3v19l-5 3z" fill="#c4553f" />
          <path d="M3 6l5 -3h13l-5 3z" fill="#f2a38c" />
          <rect x="3" y="6" width="13" height="19" fill="#e07a5f" />
          {[9, 13.5, 18].map((top) => [5.5, 10.5].map((left) => <rect key={`${String(top)}-${String(left)}`} x={left} y={top} width="3" height="2.6" fill="#8f3f30" />))}
          <rect x="7.5" y="22" width="4" height="3" fill="#3d405b" />
        </g>
      ) : (
        <g>
          <path d="M20 4l3 -2v12l-3 2z" fill="#58856a" />
          <rect x="1" y="4" width="19" height="14" fill="#6f9d7e" />
          <rect x="3" y="6" width="15" height="10" rx="1" fill="#fffaf5" />
          <path d="M10.5 18v6M7 24.5h7" stroke="#3d405b" strokeWidth="2" fill="none" />
          {found === "text" ? (
            <g>
              <rect x="4.5" y="9.4" width="9" height="3.2" fill="#e0ae4c" />
              <path d="M5 8h11M5 11h11M5 14h7" stroke="#3d405b" strokeWidth="1" fill="none" />
            </g>
          ) : null}
        </g>
      )}
    </svg>
  );
}
