// Story v2/010 Sandbox (mock): every length of the Paper Flight movements, in ms, for the Product Owner to tune with the panel's sliders.
// The defaults are the Product Owner's own values, set with those sliders on 2026-12-12.

export const PAPER_TIMING = {
  flyIn: 540, unfold: 370, formIn: 60,
  crumple: 200, ballPause: 0, throwAway: 180,
  sendPause: 350, formOut: 60, fold1: 120, fold2: 130, fold3: 120, fold4: 130, foldGap: 50, planePause: 50, flight: 500,
  cloud: 550,
};
export type PaperTiming = typeof PAPER_TIMING;

export const PAPER_SLIDERS: readonly { group: string; items: readonly [keyof PaperTiming, string, number, number][] }[] = [
  { group: "Open", items: [["flyIn", "Sheet flies in", 50, 2000], ["unfold", "Sheet unfolds", 50, 2000], ["formIn", "Form fades in", 0, 800]] },
  { group: "Cancel", items: [["crumple", "Crumpling", 50, 2000], ["ballPause", "Pause on the ball", 0, 800], ["throwAway", "Throwing away", 50, 2000]] },
  { group: "Send", items: [["sendPause", "Pause on “Sending…”", 0, 1000], ["formOut", "Form fades out", 0, 800], ["fold1", "Fold 1 · corners", 40, 1500], ["fold2", "Fold 2 · edges", 40, 1500], ["fold3", "Fold 3 · keel", 40, 1500], ["fold4", "Fold 4 · wings", 40, 1500], ["foldGap", "Pause between folds", 0, 500], ["planePause", "Pause on the airplane", 0, 1000], ["flight", "Flying away", 100, 3000], ["cloud", "Cloud appears", 0, 1500]] },
];

/** The point of the sky the airplane flies away into, and the cloud then comes out of. `middle` is the composer's horizontal middle. */
export const vanishingPoint = (view: { width: number; height: number }, middle: number): { x: number; y: number } => ({ x: Math.min(view.width - 330, middle + view.width * 0.22), y: view.height * 0.13 });

/** The unfolding begins before the sheet has quite arrived. */
export const unfoldStart = (t: PaperTiming): number => t.flyIn * 0.4;

/** When each part of the send begins, and when the airplane leaves. */
export function sendSchedule(t: PaperTiming) {
  const first = t.formOut;
  const second = first + t.fold1 + t.foldGap;
  const third = second + t.fold2 + t.foldGap;
  const fourth = third + t.fold3 + t.foldGap;
  const leave = fourth + t.fold4 + t.planePause;
  return { first, second, third, fourth, leave, total: leave + t.flight };
}

export function paperDuration(t: PaperTiming, phase: "opening" | "closing" | "sending"): number {
  if (phase === "opening") return Math.max(t.flyIn, unfoldStart(t) + t.unfold);
  if (phase === "closing") return t.crumple + t.ballPause + t.throwAway;
  return sendSchedule(t).total;
}
