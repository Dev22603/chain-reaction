## 2023-10-25 - Game Logic GC Overhead
**Learning:** In backend game logic, intermediate array allocations (like inline array creation) and higher-order functions (e.g., `.filter`) in hot loops like `applyMove` cause garbage collection bottlenecks.
**Action:** Use primitives, mathematical boundary checks, direct array mutations (like `.push()`), and classic `for (let i = 0; ...)` loops instead of `for...of` constructs to eliminate iterator allocation overhead and speed up the simulation.
