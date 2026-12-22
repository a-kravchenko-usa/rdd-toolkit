import type { CSSProperties, ReactNode, RefObject } from "react";
import { Cloud, FloatingWindow as Frame, Region, approved, cloudStyleOf, pastelIsometric, terminalStyleOf, type Box, type DocumentStyle, type Limits, type Rect, type RegionLayout, type Theme, type View } from "../foundation/index.js";
import { cloudLimits, documentLimits, isNarrow, placeholderPlace } from "./arrangement.js";
import { MARKER } from "./marker.js";

// THE FRAMES AND THE SHELL THEY STAND IN (Story v3/005, Slice 12; plan-contracts §5.2): Studio's floating window, its placeholder cloud and the region that gives them their size, their
// mode and the chips' colours. Frames and nothing about what is inside them: every body is the consumer's.

export interface FloatingWindowProps {
  /** Where the window stands. The consumer holds it. */
  readonly rect: Rect;
  /** Told the place the window is dragged or resized to, already clamped. */
  readonly onRectChange: (rect: Rect) => void;
  /** The size of the region the window stays inside. */
  readonly view: View;
  /** Left out, a document window's limits. */
  readonly limits?: Limits | undefined;
  /** Stacking order (from `useWindowStack`). */
  readonly z: number;
  readonly onRaise: () => void;
  /** Left out, the light theme's document colours. */
  readonly frame?: DocumentStyle | undefined;
  readonly scheme?: Theme | undefined;
  readonly className?: string | undefined;
  /** The window's name, for assistive technology. */
  readonly label: string;
  readonly collapsed?: boolean | undefined;
  /** The title bar and the body. */
  readonly children: ReactNode;
}

export function FloatingWindow({ rect, onRectChange, view, limits = documentLimits, scheme = "light", frame, ...rest }: FloatingWindowProps) {
  return <Frame marker={MARKER} arrange rect={rect} onRect={onRectChange} view={view} limits={limits} scheme={scheme} frame={frame ?? pastelIsometric.chrome[scheme].document} {...rest} />;
}

export interface PlaceholderCloudProps {
  readonly view: View;
  readonly scheme: Theme;
  /** Its name, for assistive technology. */
  readonly label: string;
  /** Activated: the consumer opens a terminal cloud. */
  readonly onOpen: () => void;
  readonly disabled?: boolean | undefined;
  /** Where it stands. Left out, Studio's place for it. */
  readonly box?: Box | undefined;
  readonly buttonRef?: RefObject<HTMLButtonElement | null> | undefined;
  /** What it draws in its middle (Story v3/007): a plus, the default, or the archive cabinet. */
  readonly glyph?: "plus" | "archive" | undefined;
  /** The button's name for assistive technology. Left out, "Open terminal". */
  readonly buttonLabel?: string | undefined;
}

const nothing = (): void => undefined;
const noRef: RefObject<HTMLButtonElement | null> = { current: null };

/** The dashed, empty cloud with a plus: always there, and every press of it asks for a terminal. */
export function PlaceholderCloud({ view, scheme, label, onOpen, disabled = false, box, buttonRef, glyph, buttonLabel }: PlaceholderCloudProps) {
  const at = box ?? placeholderPlace(view);
  const chrome = pastelIsometric.chrome[scheme];
  return (
    <Cloud marker={MARKER} cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)} box={at} rect={at} onRect={nothing} phase="idle" p={0} view={view} limits={cloudLimits} scheme={scheme} z={1040} fadeTop={approved.cloud.fadeTop} fadeBottom={approved.cloud.fadeBottom} label={label} {...(glyph === undefined ? {} : { glyph })} {...(buttonLabel === undefined ? {} : { buttonLabel })} closeRef={noRef} onOpen={onOpen} onClose={nothing} onRaise={nothing} buttonRef={buttonRef ?? noRef} disabled={disabled}>
      {null}
    </Cloud>
  );
}

export interface WindowRegionProps {
  /** `viewport`: the region is the page. `contained`: it fills the element it is put in. */
  readonly layout: RegionLayout;
  /** The region's size: what the frames are clamped to, and what decides whether it is narrow. */
  readonly size: View;
  readonly scheme: Theme;
  readonly className?: string | undefined;
  readonly children?: ReactNode;
}

/** The region windows and clouds stand in: its layout mode, whether it is narrow, and the chips' colours as the variables what stands in it reads. */
export function WindowRegion({ layout, size, scheme, className, children }: WindowRegionProps) {
  const chrome = pastelIsometric.chrome[scheme];
  const vars = {
    "--chip-bg": chrome.chipBackground, "--chip-text": chrome.chipText, "--chip-border": chrome.chipBorder, "--chip-hover": chrome.chipHover, "--chip-shadow": chrome.shadow, "--chip-current-bg": chrome.currentBackground,
    "--chip-current-text": chrome.currentText, "--chip-font": chrome.font,
  } as CSSProperties;
  return (
    <Region layout={layout} {...(className === undefined ? {} : { className })} data-narrow={isNarrow(size) ? "true" : "false"} style={vars}>
      {children}
    </Region>
  );
}
