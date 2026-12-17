# Task items

## Checked and unchecked

- [x] A completed task
- [ ] An open task
- [ ] An open task with a title long enough that it wraps onto a second and probably a third line, so you can see where the wrapped text aligns relative to the checkbox
- [x] A completed task containing ~~text that was already struck through~~ and `inline code`

## Parent slices with sub-slices

- [x] **1. A finished parent slice**
  - **Scope:** Everything needed for the first demoable step.
  - **Dependencies:** None.
  - [x] **1.1 First sub-slice.** Done.
  - [x] **1.2 Second sub-slice.** Done, with a sentence long enough to wrap in a normal document window.
  - **Verify:** Deterministic.
- [ ] **2. A parent slice in progress**
  - **Scope:** The second step.
  - [x] **2.1 First sub-slice.** Done.
  - [ ] **2.2 Second sub-slice.** Open, with children of its own.
    - [x] A check inside the sub-slice
    - [ ] Another check
  - [ ] **2.3 Third sub-slice.** Not started.
- [ ] **3. A parent slice not started**
  - [ ] **3.1 Only sub-slice**

## Ordered task items: number and checkbox

1. [x] First step, done
2. [ ] Second step, open
3. [ ] Third step, with text long enough to wrap so that the alignment of an ordered task item can be judged

## Unusual items

- [ ] A task with several paragraphs.

  This is its second paragraph. It should line up with the first one and read as part of the same task.

  And a third.

- [x] A task followed by a code block:

  ```bash
  npm test -- --workspace apps/studio
  ```

- [ ] A task with a quote:

  > The Product Owner approves the direction before implementation.

## Tasks and ordinary bullets in one list

- [x] This one is a task
- This one is an ordinary bullet
- [ ] This one is a task again
