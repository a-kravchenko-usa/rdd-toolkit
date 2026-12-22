import { useEffect, useState } from "react";
import type { CSSProperties, SyntheticEvent } from "react";
import type { ImageInline } from "./markdown.js";

// Story v2.4/005, plan §4.2 (FR-001, FR-005, FR-010, FR-011; NFR-002, NFR-005): an image the consumer supplies the bytes of. This module holds the package's only
// `<img>`, and its address is always a `blob:` address made HERE from the supplied `Blob`: no text of a document can become an image address. The image stays hidden
// until it has loaded, with the marker in its place; the address is revoked as soon as the image has loaded or failed (the browser goes on drawing it).

/** What the consumer knows of one image of the document. `address` is the address the document writes for it, when that is not `target` (a theme's variant). */
export type ImageView =
  | { readonly state: "pending"; readonly address?: string | undefined }
  | { readonly state: "ready"; readonly blob: Blob; readonly address?: string | undefined }
  /** `reason` is the consumer's, in words. */
  | { readonly state: "refused"; readonly reason: string; readonly address?: string | undefined };

const LOADING_WORDS = "Loading";
/** The browser could not draw the bytes it was given. */
const UNDRAWN_WORDS = "Unsupported format";

/** The marker that stands where an image is not shown: its alternative text, its address and why, in words. */
function Marker(props: { alt: string; address: string; words: string }) {
  return (
    <span className="image-marker">
      [image: {props.alt === "" ? "no alternative text" : props.alt} — {props.address} — {props.words}]
    </span>
  );
}

/** The picture's own size, known once it has loaded; an SVG may have none. */
interface Natural {
  readonly width: number;
  readonly height: number;
}

/**
 * The requested size (FR-006), as attributes and a style object, which the content security policy allows. The stylesheet keeps an image within the text and lets
 * its height follow its width; so a reduced image keeps its proportions, the requested ones when both are given.
 */
function sized(image: ImageInline, natural: Natural | undefined): { readonly width?: number; readonly style?: CSSProperties } {
  const { width, height } = image;
  if (typeof width === "number") return { width, ...(height === undefined ? {} : { style: { aspectRatio: `${String(width)} / ${String(height)}` } }) };
  if (width !== undefined) return { style: { width, ...(height === undefined ? {} : { height }) } };
  if (height === undefined) return {};
  // a height alone: the width follows from the picture's own proportions once they are known
  if (natural === undefined || natural.width === 0 || natural.height === 0) return { style: { height } };
  return { width: Math.round((height * natural.width) / natural.height), style: { aspectRatio: `${String(natural.width)} / ${String(natural.height)}` } };
}

function Supplied(props: { blob: Blob; image: ImageInline; address: string }) {
  const [source, setSource] = useState<{ readonly blob: Blob; readonly url: string }>();
  const [settled, setSettled] = useState<{ readonly url: string; readonly drawn: boolean; readonly natural?: Natural }>();
  useEffect(() => {
    const url = URL.createObjectURL(props.blob);
    setSource({ blob: props.blob, url });
    return () => URL.revokeObjectURL(url);
  }, [props.blob]);
  const url = source?.blob === props.blob ? source.url : undefined;
  const drawn = url !== undefined && settled?.url === url ? settled.drawn : undefined;
  const settle = (outcome: boolean, event: SyntheticEvent<HTMLImageElement>): void => {
    if (url === undefined) return;
    URL.revokeObjectURL(url);
    setSettled({ url, drawn: outcome, natural: { width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight } });
  };
  return (
    <>
      {url === undefined || drawn === false ? null : (
        // an absent alternative text stays empty: none is invented (FR-005)
        <img key={url} className="preview-image" src={url} alt={props.image.alt} hidden={drawn !== true} {...sized(props.image, drawn === true ? settled?.natural : undefined)} onLoad={(event) => settle(true, event)} onError={(event) => settle(false, event)} />
      )}
      {drawn === true ? null : <Marker alt={props.image.alt} address={props.address} words={drawn === false ? UNDRAWN_WORDS : LOADING_WORDS} />}
    </>
  );
}

export function PreviewImage(props: { image: ImageInline; view: ImageView }) {
  const { image, view } = props;
  const address = view.address ?? image.target;
  if (view.state === "ready") return <Supplied blob={view.blob} image={image} address={address} />;
  return <Marker alt={image.alt} address={address} words={view.state === "pending" ? LOADING_WORDS : view.reason} />;
}
