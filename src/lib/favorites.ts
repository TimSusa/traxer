export function isFavorite(favorites: readonly string[], folderPath: string): boolean {
	return favorites.includes(folderPath);
}

/** Add when absent, remove when present — one source of truth for the star toggle. */
export function toggleFavorite(
	favorites: readonly string[],
	folderPath: string,
): readonly string[] {
	return favorites.includes(folderPath)
		? favorites.filter((entry) => entry !== folderPath)
		: [...favorites, folderPath];
}
