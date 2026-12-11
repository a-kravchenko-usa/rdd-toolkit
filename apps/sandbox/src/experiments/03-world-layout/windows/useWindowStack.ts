import { useCallback, useState } from "react";

// Foreground order of the floating windows: which one is in front. Clicking a window raises it; opening one raises it. It knows
// nothing about what the windows are, so more windows later only means more ids.

const BASE = 1060;

export function useWindowStack(initial: readonly string[]): { z: (id: string) => number; raise: (id: string) => void } {
  const [order, setOrder] = useState<readonly string[]>(initial); // back to front
  const raise = useCallback((id: string) => setOrder((current) => (current[current.length - 1] === id ? current : [...current.filter((other) => other !== id), id])), []);
  const z = useCallback((id: string) => BASE + Math.max(0, order.indexOf(id)) * 2, [order]);
  return { z, raise };
}
