## 2026-06-26 - Decoupling Label Wrapping for Inputs
**Learning:** When creating accessible forms, wrapping an <input> and its hint text within a single <label> tag causes screen readers to incorrectly read the hint text as part of the primary accessible name. **Action:** Separate the label and input using a <div> wrapper, and explicitly link the hint to the input using aria-describedby.
