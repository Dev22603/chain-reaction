## 2024-06-23 - Separating Form Labels and Hints

**Learning:** Wrapping a form input and its hint/helper text within a single `<label>` tag causes screen readers to incorrectly announce the hint as part of the primary accessible name. This makes the label overly verbose and can confuse users.
**Action:** Always separate the input and hint using a `<div>` wrapper. Use a distinct `<label htmlFor="...">` for the label text, and link the hint using the `aria-describedby` attribute on the input, pointing to the unique ID of the hint element. Use `useId()` in React to robustly generate these unique IDs.
