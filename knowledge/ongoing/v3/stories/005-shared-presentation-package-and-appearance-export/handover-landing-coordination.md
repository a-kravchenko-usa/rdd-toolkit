# Coordination handover to the Landing Product Owner — T-2 (`v3/005`)

- **From:** RDD Toolkit, Story `v3/005` Shared Presentation Package & Appearance Export, specification Revision 2 (2026-12-17).
- **To:** the RDD Toolkit Landing Product Owner.
- **Authority:** information for Landing. The Toolkit defines the contracts and Landing cites them. Nothing here changes a Landing record; updating Landing's records is the Landing Product Owner's action.

## 1. What the Toolkit has decided

| Topic | Toolkit decision | Spec |
|---|---|---|
| Package | `@rdd-toolkit/presentation`, a new workspace that Studio's page is built from | D-1, FR-001, FR-002 |
| Entries | `./appearance`, `./appearance/base-palette.css`, `./world`, `./windows`, `./snapshot`, plus `./commands`, `./preview` and `./source`; final names confirmed at Plan | FR-005 |
| Addendum | Received and accepted as consumer requirements. All Essentials (N-07, N-08, N-09, N-11, N-12, N-13, N-14 with Source, N-16, N-17) are in scope. **N-15 Knowledge Search and Working Tree Review are deferred** | D-2 |
| Manifest | Version 1 extended compatibly: kind `presentation`, contracts `appearance`, `snapshot`, `components` at major 1, and `studioBuiltFrom`. Compatibility is verified against Landing's actual parser and gates, read-only. An incompatible change would come back as a separate decision | D-3, FR-052, AC-058 |
| `@codemirror` | Present only in `./preview` (highlighting packages) and `./source` (read-only editor). Absent from every other entry | D-5, FR-044 |
| `Q-020` and accessibility | The way back's lettering is corrected to at least 4.5:1 in the package (and so in Studio). Remaining WCAG 2.2 AA gaps are fixed or registered as Toolkit Issues. **There is no consumer departure mechanism for colors** | D-7, FR-046, BR-001 |
| Provenance | `studioBuiltFrom` is backed by package-content evidence, not by revision equality. It is present in every release that carries the artifact, including Documentation-only ones | FR-051 |
| Delivery | Toolkit completion requires the chain: verified local artifact → ordered `internal` release meeting X-2 → separate public-presentation decision → `public-presentation` release meeting X-3 → final currency and provenance verification → handover. Each release is a separate, explicitly authorized operation | D-8, FR-060 |
| Timing | One Story. The foundation, appearance, snapshot, world, frames and release support are sequenced early. **No intermediate checkpoint unblocks Landing by itself**: Landing's X-2 and X-3 gates need the releases above | D-9 |

## 2. Ownership of the accessibility requirements

The package owns contained component behavior. Landing owns its website layout and orchestration.

| Requirement | Toolkit package | Landing |
|---|---|---|
| 320 CSS pixel containers | Components work inside a 320 px container | The container and the page reflow |
| 200 % text | Components usable and unclipped | The page's own text and layout |
| Touch navigation | Pointer-event touch for the carousel, journey, entries and frames | — |
| Non-drag carousel | A single-pointer control, an option off by default (not shown in Studio) | **Enable it in the demo** |
| Suspension while hidden | No ambient animation or tween while hidden | — |
| Ambient pause | The pause and resume mechanism | **The visible pause control and its placement** (SC 2.2.2) |

## 3. Landing-side obligations and blocking effects

| Item | Obligation on Landing | Blocks S005 | Blocks S006 |
|---|---|---|---|
| A-2 capabilities field rejected | Revise S005 FR-041 and AC-047(b) to check capabilities by contract majors and the `components` contract's documented exports | **Yes**, until revised | No |
| A-9 matching CLI out of scope | Obtain a `rdd` CLI of the pinned methodology version by another route for the S005 recordings and FR-034(b) | **Possibly**, if none is available | No |
| A-13 window policies | Apply the exported arrangement rules. Own the window policies (one per document, pin and unpin, terminal limit) and any statement text, and say so in S005 FR-020 and C-17 | No | No |
| A-1 carousel control | Enable the optional control | No | No |
| A-6 reflow | Container and page reflow | No | No |
| A-8 tap | Explain taps from handler calls | No | No |
| Artifact kinds | The appearance export is an entry of the single `presentation` artifact. Align S006 spec FR text that mentions three artifacts with S006's plan and code | No | No (code already expects this) |
| Release identities | Identities are `presentation-<n>`. The S006 plan's sample `presentation-2027.1.0` is not a valid form | No | No |
| Palette names | Names follow Studio's roles (`--rdd-<group>-<name>[-<theme>][-<season>]`). Landing keeps its own mapping where Landing combines roles: `surface-hover`, night `primary-bg-hover` `#ffffff` (no dark source), and the shadow values from `frameShadow`. Landing's three departures stay Landing's | No | No |
| Seasonal accent | Explicit per-season values (spring uses `treeAlt.mid`) | No | No |
| Twilight wash | The Toolkit exports Studio's colors, stops and opacities. Landing's fixed ellipse and plain alpha stay Landing's approved rendering | No | No |
| SC-003 crossfade sky | `referenceValues` carry the `Environment` only. Landing's crossfade sky expectations must be derived from the exported per-season sky values with Landing's own blending | No | No (re-source before deleting the fixture) |
| `referenceValues` format | Instants are ISO 8601 with UTC offset plus an IANA time zone, in at least two zones, one with DST | No | No |
| Inline script | `environmentAt.toString()` targets ≤ 2,048 bytes, confirmed at Plan. Any release that changes it changes the CSP hash Landing would need | No | No |
| Remaining WCAG gaps | Any gap left open is a Toolkit Issue. Under S005 NFR-05 it blocks the demo's publication, not its development | Publication only | No |
| Carry into public presentation | Landing judges eligibility by the manifest's kind. The Toolkit's PM-2 governs which artifacts enter a `public-presentation` release | No | No |

## 4. Facts to refresh in Landing's records

- T-2 is registered and specified as Toolkit Story `v3/005` (Specify completed 2026-12-17). Landing's S005 hub and alignment record still say "not registered".
- The Toolkit has releases `presentation-2` to `presentation-5`. `presentation-5` is the preferred public-presentation release: Documentation `1.2.0`, no presentation artifact. Landing still pins `presentation-1`.
- The `presentation-*` tags exist only in the Toolkit's local repository. The remote lists none. Evidence of a "tagged revision" checked from the remote will not find them until the Toolkit Product Owner synchronizes the tags.
- The addendum's handover to the Toolkit is confirmed and recorded on the Toolkit side (2026-12-17).
