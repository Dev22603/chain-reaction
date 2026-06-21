## 2024-05-18 - [Fix Input Label Structure]
**Learning:** For accessible forms and inputs, avoid wrapping the input and its hint/helper text within a single `<label>` tag, as screen readers will incorrectly announce the hint as part of the primary accessible name.
**Action:** Instead, separate them using a `<div>` wrapper, use a distinct `<label htmlFor="...">` for the label text, and link the hint using `aria-describedby`. Use `useId()` to robustly generate unique IDs to ensure screen readers announce the hint when the input receives focus.
