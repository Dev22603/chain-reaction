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
	const candidates: Array<[number, number]> = [
		[row - 1, col],
		[row + 1, col],
		[row, col - 1],
		[row, col + 1],
	];

	return candidates.filter(([nextRow, nextCol]) => nextRow >= 0 && nextRow < rows && nextCol >= 0 && nextCol < cols);
}

// Optimized critical mass calculation: Avoids calling `getNeighbors` to prevent array allocations.
// Instead, it uses additive boundary checks to count neighbors mathematically.
export function getCriticalMass(row: number, col: number, rows: number, cols: number): number {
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

		// Optimized loop: Classic for loop instead of `for...of` eliminates iterator object allocation.
		for (let i = 0; i < unstableCells.length; i++) {
			const [unstableRow, unstableCol] = unstableCells[i];
			const cell = board[unstableRow]?.[unstableCol];

			const criticalMass = getCriticalMass(unstableRow, unstableCol, rows, cols);
			if (!cell || cell.count < criticalMass) {
				continue;
			}

			const explodingOwner = cell.owner;
			if (explodingOwner === null) {
				continue;
			}

			cell.count -= criticalMass;
			if (cell.count === 0) {
				cell.owner = null;
			}

			// Optimized neighbor updates: Inlining boundary checks and direct cell updates
			// eliminates calls to `getNeighbors()`, preventing intermediate array allocation
			// and higher order array functions in this highly active loop.
			if (unstableRow > 0) {
				const neighbor = board[unstableRow - 1]?.[unstableCol];
				if (neighbor) {
					neighbor.count += 1;
					neighbor.owner = explodingOwner;
				}
			}
			if (unstableRow < rows - 1) {
				const neighbor = board[unstableRow + 1]?.[unstableCol];
				if (neighbor) {
					neighbor.count += 1;
					neighbor.owner = explodingOwner;
				}
			}
			if (unstableCol > 0) {
				const neighbor = board[unstableRow]?.[unstableCol - 1];
				if (neighbor) {
					neighbor.count += 1;
					neighbor.owner = explodingOwner;
				}
			}
			if (unstableCol < cols - 1) {
				const neighbor = board[unstableRow]?.[unstableCol + 1];
				if (neighbor) {
					neighbor.count += 1;
					neighbor.owner = explodingOwner;
				}
			}
		}
	}

	return board;
}

export function isEliminated(board: Board, playerIndex: PlayerIndex): boolean {
	return !board.some((row) => row.some((cell) => cell.owner === playerIndex));
}
