# Release checklist

A short sample document for the world study. It is **mock content**: the same file backs many billboards, and only the filename on the billboard differs.

## Before you start

- Pull the latest `main` and confirm the working tree is clean.
- Read the open items in the version's issue index.
- Agree the scope with the Product Owner.

## Checks

| Check             | Where it runs | Needed for |
| ----------------- | ------------- | ---------- |
| Affected tests    | local         | any change |
| Onion             | local         | a commit   |
| Fixed backbone    | local         | a push     |
| Full release set  | release host  | a release  |

## Example

```bash
npm run lint
npm run typecheck
npm test
```

> A checklist is only useful if it is short enough to be read every time.

See the [project site](https://example.com/rdd) for the longer guide.
