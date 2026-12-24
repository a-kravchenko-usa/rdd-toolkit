# Size measurements

Measurements of plan §8.7, recorded by the slice that first takes each. Slice 23 completes the tables and adds the regression guards.

## `./appearance` (Slice 4, 2026-12-17)

Vite 8.4.1 library build, minified, ES2022, from the package's `dist`; gzip at level 9. Node.js 24.22.2, macOS arm64.

| What a consumer's build includes | Minified bytes | Gzip bytes |
|---|---:|---:|
| The whole entry (`environmentAt`, `basePalette`, 156 `referenceValues`) | 42,619 | 3,470 |
| `environmentAt` alone | 1,204 | 705 |
| `basePalette` alone | 4,150 | 1,046 |
| `base-palette.css`, as shipped (not minified) | 4,358 | 985 |

`environmentAt.toString()` of the compiled function: **1,266 bytes**, against the limit of 2,048 (NFR-005). Asserted by `packages/presentation/test/appearance.test.ts`.

## Studio's page against the Slice 1 baseline (Slice 4)

| File | Slice 1 | Slice 4 | Change | Tolerance |
|---|---:|---:|---:|---|
| `assets/studio.js` | 1,575,838 | 1,581,559 | +5,721 (+0.36 %) | +2 % |
| `assets/studio.css` | 46,640 | 46,640, byte-identical | 0 | +6 KB |

## Studio's page after the foundation moved (Slice 6, 2026-12-17)

| File | Slice 1 | Slice 6 | Change | Tolerance |
|---|---:|---:|---:|---|
| `assets/studio.js` | 1,575,838 | 1,581,875 (`caea0f41…6b33`) | +6,037 (+0.38 %); +316 against Slice 4 | +2 % |
| `assets/studio.css` | 46,640 | 46,713 (`aabb362b…dce8`) | +73: the one rule `.rdd-region[data-layout=viewport]{…}`; without it byte-identical to Slice 1 | +6 KB |
| `index.html` | 451 | 451, byte-identical | 0 | — |

Builds: `npm run build -- --force` 5.6 s (Slice 1: 5.0 and 5.1 s), of which the package's build is 1.3 s; the page alone (`vite build`, `NODE_ENV=production`) 0.27 s three times, as at Slice 1.

The foundation's built JavaScript, unminified as the package ships it: 288,705 bytes, 73,813 gzip. Not a consumer measurement (`./foundation` is internal); Slice 23 measures the contract entries.

## Studio's page after it draws from a snapshot (Slice 7, 2026-12-17)

| File | Slice 1 | Slice 7 | Change | Tolerance |
|---|---:|---:|---:|---|
| `assets/studio.js` | 1,575,838 | 1,589,215 (`c18bb6a5…9898`) | +13,377 (+0.85 %); +7,340 against Slice 6: the snapshot's rules and their texts, `snapshotOf` | +2 % |
| `assets/studio.css` | 46,640 | 46,713 (`aabb362b…dce8`), byte-identical to Slice 6 | +73 | +6 KB |
| `index.html` | 451 | 451, byte-identical | 0 | — |

`deriveSnapshot` and Core's record reader, which the same entry exports, are not in the page: the bundler drops them. Remaining room under the `studio.js` tolerance: 18,139 bytes.

## Studio's page and the first artifact after Slice 9 (2026-12-17)

| File | Slice 1 | Slice 9 | Change | Tolerance |
|---|---:|---:|---:|---|
| `assets/studio.js` | 1,575,838 | 1,589,215 (`c18bb6a5…9898`), byte-identical to Slice 7 | +13,377 (+0.85 %) | +2 % |
| `assets/studio.css` | 46,640 | 46,713 (`aabb362b…dce8`), byte-identical to Slice 7 | +73 | +6 KB |
| `index.html` | 451 | 451 (`79e9833f…0347`), byte-identical | 0 | — |

The F8-1 correction (`./foundation`'s browser module beside its Node module) changed no byte of Studio's page: the bundler resolves the browser module, which adds only the stylesheet import that the entry module carried before. The provenance step's Build A gives the same three digests as `npm run build`.

The presentation artifact as the release tool packs it, from the working tree with five entries still stubs: 154,164 bytes (`produce-local`), 154,182 bytes as the scratch fixture `presentation-6` with stand-in entries; 245 files. It has no runtime dependency yet, so the installed-dependency table of PD-1 is empty until `./preview` and `./source` (Slices 14, 15). Executable payloads per entry are Slice 23's.


## Studio's page through Slices 10 to 15 (2026-12-17)

Against the Slice 1 baseline (`studio.js` 1,575,838, tolerance +2 %, limit 1,607,354; `studio.css` 46,640, tolerance +6 KB, limit 52,784). One row per slice, from `npm run build`.

| After | `studio.js` | Against Slice 1 | `studio.css` | Against Slice 1 |
|---|---:|---:|---:|---:|
| Slice 10, `./world` | 1,590,537 | +14,699 (+0.93 %) | 46,713 | +73 |
| Slice 11, consumer interface | 1,598,408 | +22,570 (+1.43 %) | 47,893 | +1,253 |
| Slice 12, `./windows` | 1,599,674 | +23,836 (+1.51 %) | 47,893 | +1,253 |
| Slice 13, `./commands` | 1,600,580 | +24,742 (+1.57 %) | 48,155 | +1,515 |
| Slice 14, `./preview` | 1,600,611 | +24,773 (+1.57 %) | 49,808 | +3,168 |
| Slice 15, `./source` | 1,600,743 | +24,905 (+1.58 %) | 50,131 | +3,491 |

Room left after Slice 15: 6,611 bytes of `studio.js` and 2,653 bytes of `studio.css`. No baseline was regenerated and no tolerance changed.

## Studio's page after Slice 16 (2026-12-17)

Against the Slice 1 baseline (`studio.js` 1,575,838, limit +2 % = 1,607,354; `studio.css` 46,640, limit +6 KB = 52,784). Measured with `npm run build` after the gate. The Product Owner's direction of 2026-12-17: the budgets are preserved as approved, measured after every slice, and never raised.

| After | `studio.js` | Against Slice 1 | `studio.css` | Against Slice 1 |
|---|---:|---:|---:|---:|
| Slice 16, the way back's colors (`e24a5fdc…73bf`, `9495ce72…a222`) | 1,600,877 | +25,039 (+1.59 %) | 50,131 | +3,491 |

Slice 16 added 134 bytes of script (the tokens and the sign reading them) and no stylesheet rule. Room left: 6,477 bytes of `studio.js`, 2,653 bytes of `studio.css`.

## Studio's page after Slice 17 (2026-12-17): the `studio.js` tolerance is exceeded

| After | `studio.js` | Against Slice 1 | `studio.css` | Against Slice 1 |
|---|---:|---:|---:|---:|
| Slice 17, move and resize without dragging (`bd3b2010…cc68`, `63da8e63…e228`) | **1,607,754** | **+31,916 (+2.03 %), 400 over the limit of 1,607,354** | 52,012 | +5,372 (limit 52,784; 772 left) |

Slice 17 added 6,877 bytes of script and 1,881 of style against Slice 16. Parts of the script, each bundled alone and minified with its relative imports left out (an attribution, not a sum of the page): the pad component and its keys 4,999 bytes, the step rules 1,525, the context 84, the wiring of the frames about 270. The style is the pad's rules in the foundation's sheet and Studio's fade of the pad's buttons. No tolerance was changed and no code was removed for size. Slices 18 and 19 are not started; the table above is the measured state. Remedies for the Product Owner are in the log (F17-1).


## What a consumer's build includes, per entry (Slice 23, 2026-12-17)

Method: a page that imports one entry whole, built with the bundler Studio's page is built with (Vite 8.4.1, minified, ES2022, no code splitting of the page), and the bytes of its JavaScript and CSS files, raw and gzip level 9. Measured by `tests/browser/src/sizes.ts` and recorded in `tests/browser/baselines/sizes.json`, which `tests/browser/test/sizes.test.ts` holds each entry to, at the recorded value plus 10 % (NFR-004's regression guard). It replaces the Slice 4 method for `./appearance` (a library build of the unminified `dist`, 42,619 bytes), so the two figures are not comparable; this one is what a consumer receives. React and React DOM are in an entry's page only where the entry imports them (`./windows` is the one that imports React DOM, for the pad's portal; the reference row builds both).

| Entry | Script (bytes) | Script, gzip | Style (bytes) | Style, gzip |
|---|---:|---:|---:|---:|
| `./appearance` | 34,510 | 3,448 | 0 | 0 |
| `./snapshot` | 38,231 | 12,457 | 0 | 0 |
| `./world` | 191,436 | 62,760 | 13,781 | 3,508 |
| `./windows` | 77,434 | 26,570 | 12,796 | 3,428 |
| `./commands` | 56,225 | 20,546 | 17,725 | 4,635 |
| `./preview` | 543,567 | 182,199 | 9,436 | 2,270 |
| `./source` | 535,011 | 184,127 | 2,573 | 514 |
| `React and React DOM alone (reference)` | 217,978 | 67,137 | 0 | 0 |

- `./appearance`, `./snapshot`, `./world`, `./windows` and `./commands` contain no CodeMirror, Lezer, xterm.js or micromark code: `sizes.test.ts` searches each built page for their markers, and `isolation.test.ts` finds none in any entry's import closure (AC-056, AC-040).
- **`./preview` and `./source` are recorded separately**, as AC-056 asks. Their pages carry the Markdown, highlighting and editor libraries, which a consumer's package manager installs beside the package (PD-1): installed, the 23 runtime dependencies listed in `THIRD-PARTY-NOTICES.md`; executable payload in a consumer's build, the 543,567 and 535,011 bytes above (182,199 and 184,127 gzip). The two entries do not load each other's code and neither loads the lightweight entries' (guard).
- `environmentAt.toString()` is 1,266 bytes against the limit of 2,048 (NFR-005), asserted by `packages/presentation/test/appearance.test.ts` since Slice 4 and run in this slice's gate.

## Studio's page against the Slice 1 baseline at the end of Slice 23 (2026-12-17): the tolerance is exceeded and the overrun is accepted

Measured after `npm run build` (the gate's first step), unchanged since Slice 17 (no Studio source changed in Slices 18 to 23).

| File | Slice 1 | Slice 23 | Change | Tolerance | Result |
|---|---:|---:|---:|---|---|
| `assets/studio.js` (`bd3b2010…cc68`) | 1,575,838 | **1,607,754** | **+31,916 (+2.03 %)** | +2 % (limit 1,607,354) | **400 bytes over** |
| `assets/studio.css` (`63da8e63…e228`) | 46,640 | 52,012 | +5,372 | +6 KB (limit 52,784) | inside, 772 left |
| `index.html` (`79e9833f…0347`) | 451 | 451, byte-identical | 0 | none | unchanged |

**The exception.** The Product Owner accepted the `studio.js` overrun for this release (decision of 2026-12-17, recorded at [F17-1](../03-implementation-log.md#decisions-deviations-and-findings-1) and in the log's [decision section](../03-implementation-log.md#product-owner-decision-2026-12-17-first-release-priority)): no optimization, no redesign to recover the budget, and the tolerance is **not** changed, so the next measurement that exceeds it is again a stop to be decided. The slices that were estimated to add to it (18 and 19) are not implemented in this release, so the figure above is the release's.
