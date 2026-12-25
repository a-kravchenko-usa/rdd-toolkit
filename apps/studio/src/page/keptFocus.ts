import { useLayoutEffect, useRef, type FocusEvent, type PointerEvent, type RefObject } from "react";

// THE KEYS OF AN OPEN WINDOW (Issues Q-086 and Q-088). A window of the world hears Escape and Tab only while the focus is inside it. Its own element can therefore hold the focus: it takes it
// when a press lands on no control, on a button that the browser does not focus (WebKit) or on the title bar, whose press begins a drag and moves no focus. And when the control that held the
// focus is gone (an answered question, a name's field), the element takes it over, so that the keys still reach the window. A focus that the user took elsewhere is never brought back.

export interface KeptFocus {
  readonly tabIndex: -1;
  readonly onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  readonly onFocus: (event: FocusEvent<HTMLElement>) => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
}

/** Whether `target` is in the element itself: what the window opens elsewhere in the page (its move and resize pad) sends its events here too, and keeps its own keys. */
const within = (element: HTMLElement, target: EventTarget | null): boolean => element.contains(target as Node | null);

/** What the element that hears an open window's keys is given. */
export function useKeptFocus(window: RefObject<HTMLElement | null>): KeptFocus {
  const inside = useRef(false);
  // React reports no blur for an element that it removes itself, which is how a control that went is told from a focus that the user moved
  useLayoutEffect(() => {
    const element = window.current;
    if (element === null) inside.current = false;
    else if (inside.current && element.ownerDocument.activeElement === element.ownerDocument.body) element.focus({ preventScroll: true });
  });
  return {
    tabIndex: -1,
    onPointerDown: (event) => {
      const element = event.currentTarget;
      if (within(element, event.target) && !within(element, element.ownerDocument.activeElement)) element.focus({ preventScroll: true });
    },
    onFocus: (event) => { inside.current = within(event.currentTarget, event.target); },
    onBlur: (event) => { inside.current = within(event.currentTarget, event.relatedTarget); },
  };
}
