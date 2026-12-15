export interface VirtualWindow {
	readonly start: number;
	readonly end: number;
	readonly padTop: number;
	readonly padBottom: number;
}

/** Fixed-height windowing: only rows in [start, end) need DOM nodes. */
export function virtualWindow(
	total: number,
	scrollTop: number,
	viewportHeight: number,
	rowHeight: number,
	overscan: number,
): VirtualWindow {
	if (total <= 0 || rowHeight <= 0) {
		return { start: 0, end: 0, padTop: 0, padBottom: 0 };
	}
	const safeTop = Math.max(0, scrollTop);
	const first = Math.max(0, Math.floor(safeTop / rowHeight) - overscan);
	const visibleCount = Math.ceil(Math.max(1, viewportHeight) / rowHeight) + overscan * 2;
	const end = Math.min(total, first + Math.max(1, visibleCount));
	return {
		start: first,
		end,
		padTop: first * rowHeight,
		padBottom: Math.max(0, (total - end) * rowHeight),
	};
}
