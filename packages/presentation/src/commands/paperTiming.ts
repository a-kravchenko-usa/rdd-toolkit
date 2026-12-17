// Story v2/010 (FR-030, T-1): every length of the Paper Flight movements, in ms: the Product Owner's own values, as fixed constants. They are
// the approved case's `PAPER_TIMING` without its sliders and without its mock pause on "Sending…", which production replaces with the real wait.

export const PAPER_TIMING = {
  flyIn: 540, unfold: 370, formIn: 60,
  crumple: 200, ballPause: 0, throwAway: 180,
  formOut: 60, fold1: 120, fold2: 130, fold3: 120, fold4: 130, foldGap: 50, planePause: 50, flight: 500,
  cloud: 550,
} as const;

export type Movement = "opening" | "closing" | "sending";

/** The unfolding begins before the sheet has quite arrived. */
export const UNFOLD_START = PAPER_TIMING.flyIn * 0.4;

/** When each part of the send begins, and when the airplane leaves. */
export const SEND = (() => {
  const t = PAPER_TIMING;
  const first = t.formOut;
  const second = first + t.fold1 + t.foldGap;
  const third = second + t.fold2 + t.foldGap;
  const fourth = third + t.fold3 + t.foldGap;
  const leave = fourth + t.fold4 + t.planePause;
  return { first, second, third, fourth, leave, total: leave + t.flight };
})();

/** 586, 380 and 1,260 ms. */
export function paperDuration(movement: Movement): number {
  if (movement === "opening") return Math.max(PAPER_TIMING.flyIn, UNFOLD_START + PAPER_TIMING.unfold);
  if (movement === "closing") return PAPER_TIMING.crumple + PAPER_TIMING.ballPause + PAPER_TIMING.throwAway;
  return SEND.total;
}

/** The point of the sky the airplane flies away into, and the cloud then comes out of. `middle` is the composer's horizontal middle. */
export const vanishingPoint = (view: { width: number; height: number }, middle: number): { x: number; y: number } => ({ x: Math.min(view.width - 330, middle + view.width * 0.22), y: view.height * 0.13 });

/** The composer's horizontal middle: in the free sky, a little right of the centre, as in the approved case; centred where the window is too narrow for that. */
export const composerMiddle = (width: number): number => Math.round(width < 528 ? width / 2 : Math.max(264, Math.min(width * 0.55, width - 264)));
