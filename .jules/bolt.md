## 2024-05-15 - [Avoid intermediate allocations in hot loops]
**Learning:** In backend game logic, avoid intermediate array allocations and higher-order functions (e.g., `.filter`) in hot loops like `applyMove`. Use primitives, mathematical boundary checks, and direct array mutations (like `.push()`) to prevent garbage collection bottlenecks.
**Action:** Replace `Array.filter` and mapped arrays with straight procedural loops and mathematical checks in physics/game state update functions.

## 2024-05-15 - [Optimizing grid boundary checks]
**Learning:** When optimizing grid boundary checks in game logic (e.g., `getCriticalMass`), use an additive approach from a base of 0 (e.g., `if (row > 0) mass += 1`) rather than a subtractive approach from 4. This correctly accounts for 1x1 or 1xN grid edge cases where a cell touches multiple opposing boundaries simultaneously.
**Action:** Always test grid boundary logic against small grids (1x1, 1x2, 2x1) to ensure the logic remains correct, and use the additive method by default.

## 2024-05-15 - [Avoid `for...of` in hot loops]
**Learning:** In performance-critical JavaScript/TypeScript hot paths (e.g., game loops like `applyMove`), avoid `for...of` constructs to eliminate iterator allocation overhead. Prefer classic `for (let i = 0; i < len; i++)` loops.
**Action:** Manually convert `for...of` loops to indexed `for` loops in any function marked as a hot path or running multiple times per frame/tick.
