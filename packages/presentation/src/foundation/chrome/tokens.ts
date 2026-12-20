import type { CSSProperties } from "react";
import type { DocumentStyle } from "../look/skin.js";

/** A chip's colour without its transparency: the surface the world's own words (a chip, the caption, an entry's control) are read against must be opaque, whatever lies behind it. */
export const opaque = (color: string): string => {
  const [r, g, b] = color.match(/[\d.]+/g) ?? [];
  return r === undefined || g === undefined || b === undefined ? color : `rgb(${r}, ${g}, ${b})`;
};

/** The CSS variables the production viewer's styles read, taken from a skin's document tokens. */
export const documentVars = (style: DocumentStyle): CSSProperties => ({
    "--muted": style.muted,
    "--accent": style.accent,
    "--code-background": style.codeBackground,
    "--tok-keyword": style.token.keyword,
    "--tok-string": style.token.string,
    "--tok-number": style.token.number,
    "--tok-comment": style.token.comment,
    "--tok-meta": style.token.meta,
    "--tok-heading": style.token.heading,
    "--tok-link": style.token.link,
    "--tok-inserted": style.token.inserted,
    "--tok-deleted": style.token.deleted,
    "--w-control-hover": style.controlHover,
  } as CSSProperties);
