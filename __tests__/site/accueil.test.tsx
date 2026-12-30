import { render, screen } from "@testing-library/react";
import HomePage from "@/app/page";

test("la page d'accueil mène aux deux jeux", () => {
  render(<HomePage />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("On joue à quoi ?");
  expect(screen.getByRole("link", { name: /Qui est le…/ })).toHaveAttribute("href", "/qui-est-le");
  expect(screen.getByRole("link", { name: /C.est qui/ })).toHaveAttribute("href", "/cest-qui");
});
