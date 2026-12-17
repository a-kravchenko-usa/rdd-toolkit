import { PaperComposer as Letter, type PaperComposerProps } from "@rdd-toolkit/presentation/commands";
import { SEND_LIMIT } from "./composer.js";

// Studio's letter: the presentation package's Paper composer (Story v3/005, Slice 13), with the bound of the message Studio's Send makes.

export { startWriting } from "@rdd-toolkit/presentation/commands";

export function PaperComposer(props: PaperComposerProps) {
  return <Letter limit={SEND_LIMIT} {...props} />;
}
