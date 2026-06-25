
## 2026-06-25 - [Proper Accessible Input Associations]
**Learning:** When creating accessible form inputs, avoid wrapping the input and its hint text within a single `<label>` tag, as screen readers will incorrectly announce the hint as part of the primary accessible name.
**Action:** Use a `<div>` wrapper instead, separate the `<label htmlFor=...>` for the primary label, and robustly link any hint text using `aria-describedby` pointing to a unique ID (e.g., using React's `useId()`).
