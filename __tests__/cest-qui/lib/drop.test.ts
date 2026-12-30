import { droppedFiles } from "@/app/cest-qui/lib/drop";
import { isVideo } from "@/app/cest-qui/lib/video";

const file = (name: string, type: string) => new File(["x"], name, { type });
const fileEntry = (f: File) => ({ isFile: true, isDirectory: false, file: (ok: (f: File) => void) => ok(f) });
/** Comme le navigateur : les fichiers d'un dossier arrivent par paquets, puis un paquet vide */
const folder = (...batches: object[][]) => ({ isFile: false, isDirectory: true, createReader: () => ({ readEntries: (ok: (e: object[]) => void) => ok(batches.shift() ?? []) }) });
const dropped = (entries: object[], files: File[]) => droppedFiles({ items: entries.map((e) => ({ webkitGetAsEntry: () => e })), files } as unknown as DataTransfer);

test("un dossier déposé est ouvert, sous-dossiers compris, et trié", async () => {
  const entries = [folder([fileEntry(file("photo 10.jpg", "image/jpeg")), fileEntry(file("desktop.ini", ""))], [fileEntry(file("photo 2.jpg", "image/jpeg")), folder([fileEntry(file("film.mp4", "video/mp4"))])])];
  expect((await dropped(entries, [])).map((f) => f.name)).toEqual(["film.mp4", "photo 2.jpg", "photo 10.jpg"]);
});

test("des fichiers déposés passent tels quels : un format illisible sera signalé, pas oublié", async () => {
  const files = [file("a.jpg", "image/jpeg"), file("b.heic", "")];
  expect(await dropped(files.map(fileEntry), files)).toEqual(files);
});

test("une vidéo se reconnaît à son type, ou à son nom", () => {
  expect([file("a", "video/mp4"), file("B.MOV", ""), file("c.jpg", "image/jpeg")].map(isVideo)).toEqual([true, true, false]);
});
