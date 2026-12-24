# Product Methodology

## PM-1 Public Documentation currency

- **Scope.** The public Documentation in `public-documentation/`: its pages, their declared sources (`public-documentation/sources.json`) and the Documentation validator.
- **Activation.** Active once `public-documentation/` holds the imported pages, the Documentation validator runs in the test gates, and the impact check (`tools/presentation impact`) exists. Before that it requires nothing. Work underway at activation applies it from its next stage handoff or resumption, under the [RDD Core](DEVELOPMENT_METHODOLOGY.md#product-methodology-integration).
- **Applies when** work changes any of:
  - product behavior, or a user-visible statement or command;
  - an availability term, its definition or a publication restriction;
  - a verified platform or version fact;
  - any file that a public page declares as a source.
- **Story.**
  - Specify runs the impact check and names the affected pages, or records "none" with the reason.
  - Plan maps the page updates and their validation.
  - Tasks assigns them to slices.
  - Implement makes them and runs the Documentation validator at the parent-slice gate.
  - Reconcile, **after it has updated Fundamental**, runs the impact check again, counting its own Fundamental changes as declared sources. It re-verifies every affected page and updates it where needed, runs the validator, and confirms the obligation against evidence before closure.
- **Documented Fix.** The impact is assessed and recorded in the fix workspace. Updates are made and validated within the fix's own verification. `/rdd-reconcile-fix` confirms them, including after any Fundamental change it makes, before removing the workspace.
- **Direct Fix and authorized direct change.** The impact is assessed, and any update is made and validated within the change. The outcome is recorded in its ordinary change record or handoff.
- **Explicit verification.** A page's recorded source digests are refreshed only after its statements have been checked against the current sources and found accurate or corrected: page by page, citing the record of that check (`tools/presentation verify-page`), never as a bulk acceptance of changed bytes.
- **Development and release.** The Documentation distinguishes functionality in the reconciled development state from functionality verified in a released or installable product.
- **Product Owner decisions.**
  - Changing an availability term, its definition or a publication restriction requires authoritative evidence and the Product Owner's decision. The restrictions cover installation, existing-project migration while its full acceptance is unfinished, platform support and agent integrations.
  - Removing or renaming a published page or section identifier requires the Product Owner's decision and coordination with presentation consumers.

## PM-2 Presentation releases

- **Scope.** Presentation releases in `presentation-releases/`, produced by `tools/presentation`.
- **Activation.** Active on adoption.
- **Non-local releases** (`internal`, `public-presentation`):
  - are named by the Toolkit version, for example `v3.0.0`, one release per version: an existing release of the current version is reused as it is, never rebuilt or overwritten, and a new release needs a new Toolkit version;
  - are produced only with the release tool, from a committed, clean revision on `main`, after the Documentation validator passes, at the Product Owner's checkpoints: commit, production, and committing the result;
  - need no Git tag; if the Toolkit's own release tag of the same name exists, it must point at the source revision; no separate presentation tag, branch or commit outside `main` is made for them;
  - producing one is a separate operation that the Product Owner authorizes; no Story stage produces a release implicitly;
  - an `internal` approval and a public-presentation decision are separate, recorded Product Owner decisions;
  - a public-presentation decision requires a currency assessment against the release's described product revision, the inherited pre-publication source verification, and a statement of the content's editorial status;
  - it authorizes showing the named artifacts on the public website only: it is not npm publication, public repository authorization or product release authorization.
- **Local integration artifacts** (`local`) may be produced from any working state for development and integration. They are never ordered, approved, handed over as presentation candidates or presented publicly, and they need no checkpoint.

## PM-3 Changelog

- **Scope.** `CHANGELOG.md` in the repository root, the only place where its text is written.
- **Activation.** Active on adoption. Work underway applies it from its next stage handoff or resumption.
- **Applies when** a Story is closed, a Bug Fix is finished, or an authorized direct change is completed.
- **Entry.** The agent adds one or two lines under "Unreleased", or records in one sentence why no entry is needed. A change that a user cannot notice needs none. A correction of something never published changes the existing entry instead.
  - Story: at Reconcile, recorded in `04-reconcile.md`.
  - Documented Fix: once the fix is verified, recorded in the fix workspace; `/rdd-reconcile-fix` confirms it in its report.
  - Direct Fix and direct change: within the change, recorded in its handoff.
- **Text.** Short, plain English from the user's point of view, under New, Changed and Fixed. What a user must do after updating comes first, under "After updating". No Story or Issue numbers, tests or internal details. Links are complete `https://` addresses.
- **Before a version is published.** The text under "Unreleased" gets the version number and the publication date as its heading, and "Unreleased" stays, empty. The Product Owner approves the whole text. When only a late entry is added, the Product Owner is shown the changed lines.
- **Builds.** A publication build and a non-local presentation release stop without a finished section for their version and print it at the end. Test builds and local artifacts are not checked.
- **Knowledge versions.** `/rdd-release-version` does not change the changelog.
