// The browser entry of `@rdd-toolkit/presentation/foundation` (Story v3/005, Slice 9, F8-1): the entry's stylesheet, then exactly the exports of
// `index.ts`, its one implementation. A bundler resolves this module (the `default` condition) and delivers the stylesheet; Node resolves `index.ts`
// (the `node` condition), which imports none. Nothing else belongs here: the package's guards hold every browser entry to this form.
import "./world.css";

export * from "./index.js";
