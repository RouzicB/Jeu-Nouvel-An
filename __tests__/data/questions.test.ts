import { questions } from "@/app/data/questions";
import { situations } from "@/app/data/remarks";

test("identifiants uniques, et sans « : » (séparateur des votes)", () => {
  const ids = questions.map((q) => q.id);
  expect(new Set(ids).size).toBe(ids.length);
  ids.forEach((id) => expect(id).toMatch(/^[a-z0-9-]+$/));
});

test.each(questions.map((q) => [q.id, q] as const))("%s : question, prix et blagues bien formés", (_id, q) => {
  expect(q.text).toMatch(/ \?$/);
  expect(q.prize).toBeTruthy();
  expect(q.remarks.length).toBeGreaterThan(0);
  q.remarks.forEach((r) => expect(r).toContain("{nom}"));
});

test("aucune blague ne casse l'élision (« de Alice », « que Alice »)", () => {
  const all = [...questions.flatMap((q) => q.remarks), ...Object.values(situations).flat()];
  all.forEach((r) => expect(r).not.toMatch(/\b(de|que|le|la|ce|si) \{nom\}/i));
});
