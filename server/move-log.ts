import path from "node:path";
import type { MoveOrigin, MoveReceipt } from "../src/lib/types.ts";

/** Destination absolute path -> original location, kept for per-item undo. */
const log = new Map<string, MoveOrigin>();

function absolute(root: string, value: string): string {
	return path.isAbsolute(value) ? value : path.resolve(root, value);
}

export function recordMoves(
	target: Map<string, MoveOrigin>,
	receipts: readonly MoveReceipt[],
	root: string,
): void {
	for (const receipt of receipts) {
		const fromAbsolute = absolute(root, receipt.from);
		const toAbsolute = absolute(root, receipt.to);
		target.set(toAbsolute, { trackId: receipt.trackId, fromAbsolute, toAbsolute });
	}
}

export function originFor(target: Map<string, MoveOrigin>, toAbsolute: string): MoveOrigin | null {
	return target.get(toAbsolute) ?? null;
}

export function forgetMoves(
	target: Map<string, MoveOrigin>,
	receipts: readonly MoveReceipt[],
	root: string,
): void {
	for (const receipt of receipts) target.delete(absolute(root, receipt.to));
}

export function forgetMove(toAbsolute: string): void {
	log.delete(toAbsolute);
}

export function recordMove(receipts: readonly MoveReceipt[], root: string): void {
	recordMoves(log, receipts, root);
}

export function forgetMoveReceipts(receipts: readonly MoveReceipt[], root: string): void {
	forgetMoves(log, receipts, root);
}

export function lookupOrigin(toAbsolute: string): MoveOrigin | null {
	return originFor(log, toAbsolute);
}
