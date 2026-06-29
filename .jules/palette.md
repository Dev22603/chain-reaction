## 2023-11-20 - Input Accessibility
**Learning:** Avoiding wrapping `input` and `hint` inside a single `<label>`, as screen readers will incorrectly announce the hint as part of the primary accessible name. Instead, use a `<div>` wrapper and link the hint to the `input` using `aria-describedby`.
**Action:** Always separate `label` and `hint` using `aria-describedby` with `useId()` and a `<div>` wrapper.
