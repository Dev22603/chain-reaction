## 2024-07-07 - Screen Reader Support for Form Input Hints
**Learning:** Wrapping a form `<input>` and its corresponding hint text inside a single `<label>` element causes screen readers to misinterpret the hint text as part of the primary accessible name for the input.
**Action:** Instead of wrapping inputs and hints inside a `<label>`, use a `<div>` wrapper, provide a distinct `<label htmlFor="id">` for the label text, and link the hint text to the input using `aria-describedby` referencing the hint's unique ID.
