import { diffLines } from "./diff.js";

// Story v2/005, plan E-7 (FR-026, OQ-5, NFR-6; AC-033): the read-only comparison of the disk text and the page's text. Every line says WHICH side it is only on, in words and
// with a sign, never by color alone; unchanged context is collapsed; no merge. Beyond the bound it says the texts differ throughout and shows both.

export function Compare(props: { readonly pageText: string; readonly diskText: string }) {
  const result = diffLines(props.diskText, props.pageText);
  if (result.kind === "too-different") {
    return (
      <section className="compare" aria-label="Comparison">
        <p>The two texts differ throughout, so no line comparison is shown. Both are given below.</p>
        <h3>On disk</h3>
        <textarea readOnly value={props.diskText} rows={8} aria-label="The text on disk" />
        <h3>Your version</h3>
        <textarea readOnly value={props.pageText} rows={8} aria-label="Your text" />
      </section>
    );
  }
  return (
    <section className="compare" aria-label="Comparison">
      <p>
        {result.differing === 0 ? "The texts are equal." : `${String(result.differing)} ${result.differing === 1 ? "line differs" : "lines differ"}. Lines are marked in words and with a sign; nothing here changes either text.`}
      </p>
      <ul className="diff">
        {result.lines.map((line, index) => {
          if (line.kind === "skip") return <li key={index} className="diff-skip">… {line.count} unchanged {line.count === 1 ? "line" : "lines"}</li>;
          if (line.kind === "same") return <li key={index} className="diff-same"><span className="diff-mark">  Unchanged:</span> <code>{line.text}</code></li>;
          return line.kind === "disk" ? (
            <li key={index} className="diff-disk"><span className="diff-mark">− Only on disk:</span> <code>{line.text}</code></li>
          ) : (
            <li key={index} className="diff-mine"><span className="diff-mark">+ Only in your version:</span> <code>{line.text}</code></li>
          );
        })}
      </ul>
    </section>
  );
}
