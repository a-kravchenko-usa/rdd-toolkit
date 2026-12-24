import { useEffect, useState } from "react";
import { experiments } from "./registry.js";

// The shell decides nothing visual. An empty address opens "Two cities, one planet" (the main workspace of the experiments, since 2026-12-11; World layout stays at `#/03-world-layout`). `#/index` lists the experiments
// in the browser's own default style; `#/<id>` mounts one experiment with the whole window to itself. The only chrome is one
// faint corner link back to the index, so every experiment stays reachable (Mock data included).

const DEFAULT_ID = "04-two-cities";
const INDEX_ID = "index";

const read = (): string => globalThis.location.hash.replace(/^#\/?/, "");

export function Shell() {
  const [id, setId] = useState(read);
  useEffect(() => {
    const update = (): void => setId(read());
    globalThis.addEventListener("hashchange", update);
    return () => globalThis.removeEventListener("hashchange", update);
  }, []);

  const current = id === INDEX_ID ? undefined : experiments.find((experiment) => experiment.id === (id === "" ? DEFAULT_ID : id));
  if (current !== undefined) {
    const { Component } = current;
    return (
      <>
        <Component />
        <a
          href={`#/${INDEX_ID}`}
          title="Back to the index"
          style={{ position: "fixed", ...(current.meta.topTaken === true ? { bottom: 8 } : { top: 8 }), left: 8, zIndex: 1000, font: "12px system-ui, sans-serif", color: "#888", opacity: 0.45, textDecoration: "none", mixBlendMode: "difference" }}
        >
          ☰ index
        </a>
      </>
    );
  }
  return (
    <main>
      <h1>RDD Sandbox</h1>
      <p>Visual experiments with mock data. Nothing here is Studio. {id === INDEX_ID ? "" : `No experiment named "${id}".`}</p>
      <ul>
        {experiments.map((experiment) => (
          <li key={experiment.id}>
            <a href={`#/${experiment.id}`}>{experiment.meta.title}</a>
            {experiment.meta.description === undefined ? "" : `: ${experiment.meta.description}`}
          </li>
        ))}
      </ul>
    </main>
  );
}
