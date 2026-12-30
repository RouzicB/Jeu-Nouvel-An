import { render, screen } from "@testing-library/react";
import Providers from "@/app/components/Providers";
import ResultSlide from "@/app/components/slides/ResultSlide";

const base = { kind: "result" as const, id: "gps", number: 1, total: 3, text: "Qui est le pire ?", aside: null };

test("affiche l'élu, les scores et la blague", () => {
  const ranking = [{ id: "a", name: "Alice", votes: 3 }, { id: "b", name: "Bob", votes: 1 }];
  render(<Providers><ResultSlide screen={{ ...base, ranking, votes: 4, winners: [ranking[0]], remark: "Bien joué." }} /></Providers>);
  expect(screen.getByRole("heading", { name: "Alice" })).toBeInTheDocument();
  expect(screen.getByText("Bien joué.")).toBeInTheDocument();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("une dizaine de prénoms cités : tous affichés, et au-delà de douze on compte le reste", () => {
  const ranking = Array.from({ length: 14 }, (_, i) => ({ id: `p${i}`, name: `Prénom ${i}`, votes: 1 }));
  const slide = (n: number) => <Providers><ResultSlide screen={{ ...base, ranking: ranking.slice(0, n), votes: n, winners: ranking.slice(0, 1), remark: "Serré." }} /></Providers>;
  const { rerender } = render(slide(10));
  expect(screen.getAllByRole("listitem")).toHaveLength(10);
  expect(screen.queryByText(/autre/)).not.toBeInTheDocument();
  rerender(slide(14));
  expect(screen.getAllByRole("listitem")).toHaveLength(12);
  expect(screen.getByText(/et 2.autres, 14.votes au total/)).toBeInTheDocument();
});

test("la photo ou l'émoji des élus s'affiche en grand ; une initiale, non", () => {
  const ranking = [{ id: "a", name: "Alice", emoji: "🦆", votes: 1 }, { id: "b", name: "Bob", photo: "/photo", votes: 1 }, { id: "c", name: "Chloé", votes: 1 }];
  const { container } = render(<Providers><ResultSlide screen={{ ...base, ranking, votes: 3, winners: ranking, remark: "Serré." }} /></Providers>);
  // Une fois dans les scores, une fois en grand
  expect(screen.getAllByText("🦆")).toHaveLength(2);
  expect(container.querySelectorAll('img[src="/photo"]')).toHaveLength(2);
  expect(screen.getAllByText("C")).toHaveLength(1);
});

test("sans vote : la remarque seule", () => {
  render(<Providers><ResultSlide screen={{ ...base, ranking: [], votes: 0, winners: [], remark: "Zéro vote." }} /></Providers>);
  expect(screen.getByText("Zéro vote.")).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});
