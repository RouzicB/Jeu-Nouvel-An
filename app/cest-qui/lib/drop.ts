/** Les fichiers déposés dans la page ; un dossier est ouvert, et on n'y prend que les photos et les vidéos */
export async function droppedFiles(data: DataTransfer): Promise<File[]> {
  // À lire tout de suite : le navigateur vide la liste dès que l'événement est fini
  const entries = [...data.items].map((item) => item.webkitGetAsEntry?.()).filter((entry) => entry != null);
  const files = [...data.files];
  if (!entries.some((entry) => entry.isDirectory)) return files;
  const all = (await Promise.all(entries.map(open))).flat();
  return all.filter((file) => /^(image|video)\//.test(file.type)).sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }));
}

async function open(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) return [await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject))];
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const found: FileSystemEntry[] = [];
  // Un dossier se lit par paquets de cent, jusqu'au paquet vide
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject));
    if (batch.length === 0) break;
    found.push(...batch);
  }
  return (await Promise.all(found.map(open))).flat();
}
