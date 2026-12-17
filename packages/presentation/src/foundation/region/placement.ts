import { createContext, useContext } from "react";

// How what stands in a region is positioned (Story v3/005, FR-033): against the viewport where the region is the page, against the region where it is a box of a consumer's page.

export const ContainedContext = createContext(false);

/** The CSS `position` of a frame's own boxes: `fixed` as they have always been, `absolute` inside a contained region. */
export const usePlacement = (): "fixed" | "absolute" => (useContext(ContainedContext) ? "absolute" : "fixed");
