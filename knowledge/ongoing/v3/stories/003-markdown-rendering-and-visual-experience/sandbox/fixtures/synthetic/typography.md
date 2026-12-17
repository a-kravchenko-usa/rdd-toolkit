# Heading level one

An opening paragraph under the first heading. It has *emphasis*, **strong text**, ***both together*** and ~~strikethrough~~. It is long enough to wrap several times, which is what makes a line length comfortable or tiring: in a wide window an unlimited paragraph runs from edge to edge, and finding the start of the next line becomes work.

## Heading level two

A paragraph with many paths: the renderer lives in `Preview.tsx`, the model in `markdown.ts`, the styles in `studio.css`, the colors in `palette.ts`, the variables in `tokens.ts`, the highlighter in `highlight.ts`, anchors in `slug.ts` and links in `links.ts`.

### Heading level three

A second-order detail. Run `npm test` before claiming a result.

#### Heading level four

Text under a fourth-level heading.

##### Heading level five

Text under a fifth-level heading.

###### Heading level six

Text under a sixth-level heading.

## Code with highlighting

```ts
export interface Slice {
  readonly title: string;
  readonly done: boolean;
}

// Count the slices that are still open.
export const open = (slices: readonly Slice[]): number => slices.filter((slice) => !slice.done).length;
```

```json
{ "story": "003", "stage": "Sandbox", "approved": false }
```

---

A closing paragraph after a thematic break.
