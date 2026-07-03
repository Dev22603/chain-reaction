## 2024-05-24 - Input Accessibility: Wrapping Labels

**Learning:** When creating or fixing accessible form inputs, avoid wrapping the input and its hint/helper text within a single `<label>` tag, as screen readers will incorrectly announce the hint as part of the primary accessible name.
**Action:** Instead, separate them using a `<div>` wrapper, use a distinct `<label htmlFor="...">` for the label text, and link the hint using `aria-describedby` pointing to a unique ID (e.g., generated via `useId()` in React).
