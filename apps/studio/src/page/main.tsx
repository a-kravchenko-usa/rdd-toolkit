import { createRoot } from "react-dom/client";
import { App } from "./App";
import { installPageGuard } from "./terminal/attach/drop";
import { browserEnvironment, takeClaimTicket } from "./terminal/capability-store";
import "./studio.css";

// The claim ticket of the launch redirect's fragment leaves the address BEFORE anything is rendered (Story v2/004, PD-4); it is held in memory only.
const ticket = takeClaimTicket(browserEnvironment());
// A dropped file must never make the browser leave the page to open it, and a place that takes no drop shows the cursor that says so (Story v2.1/011, FR-006); text and link drags are not touched
installPageGuard(globalThis as unknown as Parameters<typeof installPageGuard>[0]);

const container = globalThis.document.getElementById("root");
if (container !== null) createRoot(container).render(<App ticket={ticket} />);
