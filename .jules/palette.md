## 2023-10-24 - Form Input Accessibility
**Learning:** Wrapping a form input and its hint/helper text within a single `<label>` tag causes screen readers to incorrectly announce the hint as part of the primary accessible name.
**Action:** Use a `<div>` wrapper instead. Use a distinct `<label htmlFor="...">` for the label text, and link the hint using `aria-describedby` pointing to a unique ID (e.g., generated via `useId()` in React).
