## 2024-05-24 - [Form Input Accessible Name]
**Learning:** Wrapping a text input and its helper text/hint inside a single `<label>` element causes screen readers to incorrectly announce the hint as part of the primary accessible name of the input.
**Action:** Always separate the input and hint using a generic wrapper (like `<div>`), provide a distinct `<label htmlFor="...">` for the label text, and link the helper text to the input using `aria-describedby` pointing to a unique ID (e.g. generated via `useId()`).
