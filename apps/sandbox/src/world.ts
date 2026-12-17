// The ONE bridge between the Sandbox and the visual foundation of the Studio page (`apps/studio/src/page/world/`, Story v2/007). Every Sandbox
// experiment imports the foundation through this file and nowhere else; nothing in production references the Sandbox.
export * from "../../studio/src/page/world/index.js";
// Story v3/005, Sandbox S1: one more name the candidate arrange controls need and the foundation entry does not list yet (`./windows` exports it from M7).
export { resizeRect } from "../../studio/src/page/world/chrome/window.js";
