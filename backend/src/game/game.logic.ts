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

// ⚡ Bolt Optimization: Use primitive array mutations and direct additive boundary checks
// to prevent garbage collection bottlenecks from intermediate arrays and .filter in hot loops.
export function getNeighbors(row: number, col: number, rows: number, cols: number): Array<[number, number]> {
	const neighbors: Array<[number, number]> = [];

	if (row > 0) {
		neighbors.push([row - 1, col]);
	}
	if (row < rows - 1) {
		neighbors.push([row + 1, col]);
	}
	if (col > 0) {
		neighbors.push([row, col - 1]);
	}
	if (col < cols - 1) {
		neighbors.push([row, col + 1]);
	}

	return neighbors;
}

// ⚡ Bolt Optimization: Use additive checks instead of creating a neighbor array just for length.
// This correctly handles 1x1 or 1xN edge cases by building from 0.
export function getCriticalMass(row: number, col: number, rows: number, cols: number): number {
	let mass = 0;

	if (row > 0) {
		mass += 1;
	}
	if (row < rows - 1) {
		mass += 1;
	}
	if (col > 0) {
		mass += 1;
	}
	if (col < cols - 1) {
		mass += 1;
	}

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

		for (const [unstableRow, unstableCol] of unstableCells) {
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

			for (const [neighborRow, neighborCol] of getNeighbors(unstableRow, unstableCol, rows, cols)) {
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
