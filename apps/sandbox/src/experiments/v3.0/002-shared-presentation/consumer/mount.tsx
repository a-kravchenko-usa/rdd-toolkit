// Mounts the consumer case into `#fixture` or `#root`: the page the browser tests (SC-001, SC-003 to SC-006) build and serve from the case's own sources, under a strict policy.
import { createRoot } from "react-dom/client";
import { ConsumerCase } from "./ConsumerCase.js";

const target = document.getElementById("fixture") ?? document.getElementById("root");
if (target === null) throw new Error("the consumer case needs an element to draw in");
createRoot(target).render(<ConsumerCase origin={window.location.origin} />);
