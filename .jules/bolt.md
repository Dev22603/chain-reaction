## 2025-01-20 - [Performance] Additive Mathematical Boundary Checks in Game Loops
**Learning:** In hot game loop paths like `getCriticalMass` and `getNeighbors`, using `.filter()` on statically allocated coordinate arrays introduces measurable garbage collection and iterator overhead.
**Action:** Replace `.filter()` calls and intermediate array allocations with direct, additive mathematical boundary checks (e.g. `if (row > 0) mass += 1;`) which significantly reduces execution time.
