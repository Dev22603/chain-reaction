## 2025-01-20 - Input Accessibility with Hints and Labels
**Learning:** Wrapping an `<input>`, label text, and hint inside a single `<label>` tag causes screen readers to incorrectly merge and announce the hint as part of the primary accessible name.
**Action:** When creating form inputs, always separate them using a `<div>` wrapper. Use a distinct `<label htmlFor="...">` for the label text, and programmatically associate any hints or helper text using `aria-describedby` with robustly generated IDs (e.g., via React's `useId()`).
