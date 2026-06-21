import { LIMITS } from "../constants/app.constants";

// Pure chain-reaction board logic. No I/O, no logging, no state maps —
// everything operates on the board passed in.

export type PlayerIndex = number;

export interface Cell {
	owner: PlayerIndex | null;
	count: number;
}

export type Board = Cell[][];

export function createBoard(rows: number, cols: number): Board {
	return Array.from({ length: rows }, () => Array.from({ length: cols }, (): Cell => ({ owner: null, count: 0 })));
}

export function getNeighbors(row: number, col: number, rows: number, cols: number): Array<[number, number]> {
	// ⚡ Bolt: Use direct array mutations instead of higher-order .filter to avoid allocation overhead
	const neighbors: Array<[number, number]> = [];
	if (row > 0) neighbors.push([row - 1, col]);
	if (row < rows - 1) neighbors.push([row + 1, col]);
	if (col > 0) neighbors.push([row, col - 1]);
	if (col < cols - 1) neighbors.push([row, col + 1]);
	return neighbors;
}

export function getCriticalMass(row: number, col: number, rows: number, cols: number): number {
	// ⚡ Bolt: Use additive mathematical boundary checks instead of array allocations
	let mass = 0;
	if (row > 0) mass += 1;
	if (row < rows - 1) mass += 1;
	if (col > 0) mass += 1;
	if (col < cols - 1) mass += 1;
	return mass;
}

export function applyMove(board: Board, row: number, col: number, playerIndex: PlayerIndex, rows: number, cols: number): Board {
	const selected = board[row]?.[col];
	if (!selected) {
		return board;
	}

	selected.count += 1;
	selected.owner = playerIndex;

	let remainingPasses = LIMITS.SAFETY_BREAK;

	while (remainingPasses > 0) {
		remainingPasses -= 1;

		const unstableCells: Array<[number, number]> = [];
		for (let r = 0; r < rows; r += 1) {
			for (let c = 0; c < cols; c += 1) {
				const cell = board[r]?.[c];
				if (cell && cell.count >= getCriticalMass(r, c, rows, cols)) {
					unstableCells.push([r, c]);
				}
			}
		}

		if (unstableCells.length === 0) {
			break;
		}

		// ⚡ Bolt: Use classic for loop to avoid iterator allocation overhead in hot loop
		const unstableLen = unstableCells.length;
		for (let i = 0; i < unstableLen; i += 1) {
			const [unstableRow, unstableCol] = unstableCells[i] as [number, number];
			const cell = board[unstableRow]?.[unstableCol];
			if (!cell || cell.count < getCriticalMass(unstableRow, unstableCol, rows, cols)) {
				continue;
			}

			const explodingOwner = cell.owner;
			if (explodingOwner === null) {
				continue;
			}

			const criticalMass = getCriticalMass(unstableRow, unstableCol, rows, cols);
			cell.count -= criticalMass;
			if (cell.count === 0) {
				cell.owner = null;
			}

			const neighbors = getNeighbors(unstableRow, unstableCol, rows, cols);
			const neighborsLen = neighbors.length;
			for (let j = 0; j < neighborsLen; j += 1) {
				const [neighborRow, neighborCol] = neighbors[j] as [number, number];
				const neighbor = board[neighborRow]?.[neighborCol];
				if (!neighbor) {
					continue;
				}

				neighbor.count += 1;
				neighbor.owner = explodingOwner;
			}
		}
	}

	return board;
}

export function isEliminated(board: Board, playerIndex: PlayerIndex): boolean {
	return !board.some((row) => row.some((cell) => cell.owner === playerIndex));
}
