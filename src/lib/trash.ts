export const HomeTrashFolderName = ".Trash";
export const VolumeTrashFolderName = ".Trashes";

function inside(folder: string, candidate: string): boolean {
	return candidate === folder || candidate.startsWith(`${folder}/`);
}

/** Only OS-managed Trash locations are valid absolute undo sources. */
export function isInOsTrash(absolute: string, home: string, volumesDir: string): boolean {
	if (inside(`${home}/${HomeTrashFolderName}`, absolute)) return true;
	if (!inside(volumesDir, absolute)) return false;
	const remainder = absolute.slice(volumesDir.length + 1);
	return remainder.indexOf(`/${VolumeTrashFolderName}/`) > 0;
}
