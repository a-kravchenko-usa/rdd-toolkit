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

**Status at the end of Implement (2026-12-17).** By the Toolkit Product Owner's decision of 2026-12-17 the first release is prioritized over further accessibility functionality. Of the rows above, this release's package provides **only**: components that work in a container (they lay out against the container's size, and are not scaled below 640 px); pointer-event handling that the world already had (the carousel drag and the journey were exercised with synthesized touch pointers in two browser engines, no device); and the move and resize key of frames and clouds (Studio's too). It does **not** provide, and Landing must not plan against: the non-drag carousel option (`carouselControls`), the ambient pause (`motion.ambient`), suspension while the document is hidden, the narrow-container layout and its 320 px and 200 % verification, or the accessibility audit. They stay approved and open in the Story and are carried by the version transition. The right-hand cells "Enable it in the demo" and "The visible pause control" therefore cannot be acted on against this release. The list is in `packages/presentation/CONTRACTS.md`, "Not provided in this version".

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

## Consumer-side validation gap: peer dependencies (recorded 2026-12-17)

Recorded at the Product Owner's direction on the acceptance of Slice 9, for the Story 006 coordination. Landing's artifact gates and pre-check have no rule on peer dependencies: in the compatibility run of 2026-12-17 (negative `n4` of [the record](./verification/landing-compat-2026-12-17.md)) an artifact with a peer dependency outside React passed them. The Toolkit refuses to produce such an artifact. Whether Landing adds a rule of its own is Landing's decision. Nothing was changed in Landing.

## 5. Entries as built (2026-12-17, Implement, Slice 24)

The contract entries, with the exact names each exports listed in the package's `CONTRACTS.md` (held equal by a test): `./appearance` and `./appearance/base-palette.css` (contract `appearance` 1), `./snapshot` (`snapshot` 1), and `./world`, `./windows`, `./commands`, `./preview` and `./source` (`components` 1). `./foundation` is internal, outside every contract and **not for Landing**. The local artifact of this state holds the Documentation artifact and the presentation artifact (338 files, 244,443 bytes) with `studioBuiltFrom`; it is a local integration artifact, not a release. No ordered release, tag or approval exists for it. The Toolkit's compatibility check against Landing's gates is [complete and compatible](./verification/landing-compat-final-2026-12-17.md): the committed releases keep their results, and fixture releases with the presentation artifact (internal, Documentation-only, public-presentation) and the local artifact pass every gate Landing applies, install offline by Landing's process and pass `prepare` in the `documentation` and `visual` phases. **Releases:** `presentation-6` (internal; Documentation `1.2.0`, presentation `1.0.0`), `presentation-7` (internal; Documentation `1.3.0`, the same presentation artifact) and **`presentation-8` (public-presentation, 2026-12-17)**, which carries both from `presentation-7` byte for byte and is the preferred release for Landing's visual phase. All three exist as local tags and committed directories in the Toolkit repository only: **nothing was pushed or published to npm**, so Landing must receive them as files (the release directory), as before. Only `presentation-8` is approved for public presentation, for the public website only. `Q-020` (the way back's contrast) is resolved in the package. Landing's records were not read for write and not changed.

## 6. Final handover (2026-12-17)

**What Landing receives:** the presentation artifact `@rdd-toolkit/presentation` `1.0.0` (entries `./appearance`, `./appearance/base-palette.css`, `./snapshot`, `./world`, `./windows`, `./commands`, `./preview`, `./source`; contracts `appearance`, `snapshot`, `components` at major 1; documented in the package's `CONTRACTS.md`) and Documentation `1.3.0`, in `presentation-8`.

**What it does not provide (planned for a later Toolkit version, not blockers of adoption):** the optional non-drag carousel control (`carouselControls`), the ambient pause and hidden-page suspension (`motion.ambient`), the narrow-container layout and its 320 px and 200 % verification, an accessibility audit, and any screen-reader or real-device verification. Landing's items A-1 (enable the carousel control), the visible pause control, and the 320 px/200 % container claims therefore cannot be met against this release; Landing's WCAG obligations for its own page stay Landing's, and under Landing's rule the open gaps block the demo's publication, not its development. The window and cloud move and resize key is delivered; its end-to-end test is open.

**Compatibility:** Landing's actual gates, offline installation and `prepare` passed for fixtures of the same shape (internal, Documentation-only, public-presentation) in both phases ([record](./verification/landing-compat-final-2026-12-17.md)). Landing's own build and tests were not run. Landing has no rule on peer dependencies (unchanged observation).

**Toolkit-side status:** Story `v3/005` Implement `Completed` at the accepted scope; Slices 17 to 20 are open and carried by the Story. Landing's records were not changed by the Toolkit; updating them (S006's state, the pin, A-2, A-9) is the Landing Product Owner's action.
