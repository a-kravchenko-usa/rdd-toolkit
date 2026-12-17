# Heading one with `code` and *emphasis*

A paragraph with **strong**, *emphasis*, ~~struck~~, `inline code`, a hard\
break, an autolink https://example.org/auto and a [reference][ref].

## Lists

- tight one
- tight two with a [link that opens](./opens.md)
  - nested bullet
    1. nested number
    2. another number
- tight three

  second paragraph makes this list loose

* loose a

* loose b

  with a second paragraph

8. eight
9. nine
10. ten

0. zero based

### Tasks

- [ ] **1. An open parent task**
  - **Scope:** what it covers
  - [x] 1.1 a done child with a [broken link](./broken.md)
  - [ ] 1.2 an open child
    - [ ] 1.2.1 deeper
- [x] 2. A done parent
- [ ]
- [ ] ```
      code first
      ```

1. [ ] an ordered open task
2. [x] an ordered done task

- [x] loose done task

  with a second paragraph

- [ ] loose open task

> - [ ] a task inside a quote
>
> and a paragraph after it

#### Tables

| Left | Center | Right |
|:-----|:------:|------:|
| a | b | c |
| [blocked](./blocked.md) | [unchecked](./unknown.md) | [external](https://example.org/x) |

- an item holding a table

  | One |
  |-----|
  | cell |

##### Blocks

> A quotation with `code`.
>
> 1. and a list

---

```ts
const answer = 42; // a comment
```

- an item with code:

  ```sh
  echo hello
  ```
- an item with a quote

  > quoted inside
- an item with a heading

  ### inside an item

###### Markers and outcomes

<div>raw html block</div>

Inline <b>raw</b> html, an image ![alt words](./picture.png) and one without ![](./bare.png).

[not checked](./later.md), [unsupported](./query.md?x=1), [not followed](mailto:someone@example.org), [a long link to another document whose words run on for a while so that it wraps](./opens.md).

[ref]: ./opens.md "A title"
