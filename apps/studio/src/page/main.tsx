import { createRoot } from "react-dom/client";
import { App } from "./App";
import { browserEnvironment, takeClaimTicket } from "./terminal/capability-store";
import "./studio.css";
import "./documents/preview.css";

// The claim ticket of the launch redirect's fragment leaves the address BEFORE anything is rendered (Story v2/004, PD-4); it is held in memory only.
const ticket = takeClaimTicket(browserEnvironment());

const container = globalThis.document.getElementById("root");
if (container !== null) createRoot(container).render(<App ticket={ticket} />);
