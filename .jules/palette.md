## 2024-05-18 - [Input Accessibility Improvement]
**Learning:** In the Input component, wrapping both the input and the helper/hint text within a single `<label>` element causes screen readers to incorrectly announce the hint as part of the primary accessible name, creating a confusing experience.
**Action:** Always separate the input and its hint/helper text. Wrap them in a `<div>`, use a distinct `<label htmlFor="...">` for the label text, and link the hint to the `<input>` element using the `aria-describedby` attribute and a unique generated ID (via `useId()`).
