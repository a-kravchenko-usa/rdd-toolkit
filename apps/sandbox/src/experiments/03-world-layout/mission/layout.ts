// The proportions of the three regions of Mission Control. Pure arithmetic, so it is testable and the controls and the screen agree.
//
// The panoramic window and the ribbon are each a share of the viewport's height; the central working display takes whatever is left. The
// shares are an INITIAL configuration, adjustable, but each region keeps a minimum pixel height so a short window never breaks the layout.

export interface MissionLayout {
  /** Panoramic window height, % of the viewport. */
  windowPct: number;
  /** Navigation ribbon height, % of the viewport. */
  ribbonPct: number;
  /** One module's outer size and the gap between modules (px). */
  moduleW: number;
  moduleH: number;
  moduleGap: number;
}

export const defaultLayout: MissionLayout = { windowPct: 15, ribbonPct: 15, moduleW: 148, moduleH: 80, moduleGap: 10 };

export const MIN_WINDOW = 64;
export const MIN_RIBBON = 128;
export const MIN_CENTER = 160;
/** The breadcrumb / operations row at the top of the ribbon, the ribbon's own padding, and room for its scrollbar (px). */
export const CRUMB_ROW = 30;
export const RIBBON_PAD = 12;
export const SCROLLBAR = 12;

export interface Regions {
  window: number;
  ribbon: number;
  center: number;
}

export function regionsOf(viewHeight: number, layout: MissionLayout): Regions {
  let window = Math.max(MIN_WINDOW, Math.round((viewHeight * layout.windowPct) / 100));
  let ribbon = Math.max(MIN_RIBBON, Math.round((viewHeight * layout.ribbonPct) / 100));
  // On a very short viewport the central display still gets its minimum: the other two give way, proportionally.
  const room = viewHeight - MIN_CENTER;
  if (window + ribbon > room && room > 0) {
    const k = room / (window + ribbon);
    window = Math.max(40, Math.floor(window * k));
    ribbon = Math.max(80, Math.floor(ribbon * k));
  }
  return { window, ribbon, center: Math.max(0, viewHeight - window - ribbon) };
}

/** The tallest module the ribbon can hold without clipping. */
export const moduleRoom = (ribbonHeight: number): number => Math.max(48, ribbonHeight - CRUMB_ROW - RIBBON_PAD - SCROLLBAR);

/** A module's height, kept within what the ribbon can hold. */
export const moduleHeightIn = (wanted: number, ribbonHeight: number): number => Math.min(wanted, moduleRoom(ribbonHeight));
