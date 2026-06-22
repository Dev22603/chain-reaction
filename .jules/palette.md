## 2024-05-24 - Accessible Input Labels
**Learning:** Wrapping an input and its label/hint text inside a single `<label>` tag is a common anti-pattern that causes screen readers to misread the hint or associate the entire block incorrectly.
**Action:** When creating form inputs, always wrap the unit in a `<div>`, use a distinct `<label htmlFor="...">` for the text, and link the hint to the input via `aria-describedby` (using `useId()` for robustness in React).
