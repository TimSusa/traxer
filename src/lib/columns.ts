export const MIN_COLUMN_WIDTH_PX = 60;

/** Pure column-width update for a pointer drag on a table header. */
export function resizeColumn(
	widths: Record<string, number>,
	key: string,
	delta: number,
): Record<string, number> {
	const current = widths[key] ?? 120;
	return { ...widths, [key]: Math.max(MIN_COLUMN_WIDTH_PX, current + delta) };
}
