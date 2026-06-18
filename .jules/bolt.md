## 2026-06-18 - [Optimize getCriticalMass and getNeighbors]
**Learning:** In hot game loops, using higher-order array functions like .filter() and determining counts via array length creates massive intermediate garbage collection overhead. Boundary checks should be purely mathematical or use direct .push() mutation. Furthermore, calculating boundaries by adding from 0 (rather than subtracting from 4) safely accounts for 1xN grids.
**Action:** Avoid allocating arrays just to check their length. Use direct boundary conditions for simple counts.
