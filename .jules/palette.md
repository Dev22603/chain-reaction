## 2024-06-30 - [Form Input Accessibility]
**Learning:** Wrapping an input and its hint/helper text inside a `<label>` tag causes screen readers to incorrectly announce the hint as part of the primary accessible name.
**Action:** Always separate the input, label text, and hint into a `<div>` wrapper. Use a distinct `<label htmlFor="...">` for the label text, and link the hint to the input using `aria-describedby` pointing to a unique ID generated via `useId()`.
