import type { CSSProperties } from "react";
import type { DocumentStyle } from "../look/skin.js";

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
