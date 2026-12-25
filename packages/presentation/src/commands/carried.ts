import { carriedVersion } from "../../../core/src/shared/targets.js";
import type { Draft } from "./composer.js";

// Story v3.1.1/004: kept out of the package's public entries, as `rename.ts` is.

/** Whether the letter holds nothing of the user's: no text, or only the version's path it opened with. It is then as good as empty: it does not complain until Send is pressed. */
export const holdsNothing = ({ command, target, text }: Draft): boolean => text === "" || text.trim() === carriedVersion(command, target.kind, target.path);
