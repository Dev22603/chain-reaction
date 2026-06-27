## 2024-06-27 - [Accessible Input with Hints]
**Learning:** Avoid wrapping inputs and their hint/helper texts within a single `<label>` tag, as screen readers may incorrectly announce the hint as part of the primary accessible name.
**Action:** Separate them using a `<div>` wrapper, use a distinct `<label htmlFor="...">` for the label text, and link the hint to the input using `aria-describedby` (generating unique IDs robustly with `useId()`).
