## 2024-06-25 - Accessible Forms Pattern
**Learning:** For accessible forms and inputs, wrapping the input and its hint/helper text within a single `<label>` tag causes screen readers to incorrectly announce the hint as part of the primary accessible name, rather than as a secondary description.
**Action:** Un-nest the input and hint from the `<label>`, use a wrapping `<div>`, use a distinct `<label htmlFor="...">` for the main label text, and link the hint text robustly using `aria-describedby` on the input, pointing to a unique ID generated for the hint text element (e.g., via `useId()`).
