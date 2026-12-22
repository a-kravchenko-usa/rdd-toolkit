// Story v3/005, Slice 21: the Story's Sandbox consumer case (route `#/v3.0/002-shared-presentation`). It replaces the Sandbox S1 review case. Everything under `consumer/` imports the
// presentation package's contract entries and nothing else of the Toolkit (guard: `apps/sandbox/test/consumerCase.test.ts`). The approved S1 designs whose implementation is not part
// of this release are kept in `../002-shared-presentation-candidates/`.
import type { ExperimentMeta } from "../../../shell/types.js";
import { ConsumerCase } from "./consumer/ConsumerCase.js";

export const meta: ExperimentMeta = { title: "v3/005 Shared presentation, consumer case", description: "the package's contract entries used as a website uses them: world, window, preview and source over a synthetic snapshot" };

export default function SharedPresentationConsumerCase() {
  return <ConsumerCase origin={window.location.origin} />;
}
