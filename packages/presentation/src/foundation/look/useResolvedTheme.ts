import { useEffect, useState } from "react";
import type { Theme } from "./skin.js";

/** A theme choice resolved to light or dark: "system" follows the operating system's preference, live. */
export function useResolvedTheme(choice: Theme | "system"): Theme {
  const [systemDark, setSystemDark] = useState(() => globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false);
  useEffect(() => {
    const media = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
    if (media === undefined) return;
    const onChange = (event: MediaQueryListEvent): void => setSystemDark(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return choice === "system" ? (systemDark ? "dark" : "light") : choice;
}
