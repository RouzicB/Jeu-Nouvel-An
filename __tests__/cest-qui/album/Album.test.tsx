import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Album from "@/app/cest-qui/components/album/Album";
import { editCards, HERE, ONLINE } from "@/app/cest-qui/lib/copies";
import type { AlbumView } from "@/app/cest-qui/types";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/app/cest-qui/lib/usePhoto", () => ({ usePhoto: () => undefined, forgetPhoto: jest.fn() }));

/** Un serveur dont l'album répond ceci ; le bon mot de passe est « champagne » */
function server(first: AlbumView, opened: AlbumView = first) {
  let view = first;
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    const ok = (data: unknown) => ({ ok: true, status: 200, json: async () => data });
    if (!url.endsWith("/cle")) return ok(view);
    if (JSON.parse(init.body as string).password !== "champagne") return { ok: false, status: 403, json: async () => ({ error: "Ce n'est pas le bon mot de passe." }) };
    view = opened;
    return ok({});
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  editCards(HERE, () => []);
  editCards(ONLINE, () => []);
});

test("album en ligne : un mot de passe, puis les photos", async () => {
  const user = userEvent.setup();
  server({ status: "locked" }, { status: "open", cards: [{ id: "a", name: "Emma" }] });
  render(<Album />);
  const field = await screen.findByLabelText(/mot de passe/);
  await user.type(field, "mousseux");
  await user.click(screen.getByRole("button", { name: /Ouvrir/ }));
  expect(await screen.findByText("Ce n'est pas le bon mot de passe.")).toBeInTheDocument();
  await user.clear(field);
  await user.type(field, "champagne{Enter}");
  expect(await screen.findByDisplayValue("Emma")).toBeInTheDocument();
  expect(screen.getByText(/L'album est en ligne/)).toBeInTheDocument();
});

test("les photos déjà dans ce navigateur ne partent que si on le demande", async () => {
  server({ status: "open", cards: [] });
  editCards(HERE, () => [{ id: "a", name: "Emma" }, { id: "b", name: "Omar" }]);
  render(<Album />);
  expect(await screen.findByText(/2 photos de ce navigateur ne sont pas en ligne/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Les mettre en ligne" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Lancer la partie/ })).toBeEnabled();
});

test("site pas réglé : l'album reste dans le navigateur, et on dit ce qui manque", async () => {
  server({ status: "local", missing: ["le stockage Blob", "la variable ALBUM_PASSWORD"] });
  editCards(HERE, () => [{ id: "a", name: "Emma" }]);
  render(<Album />);
  expect(await screen.findByDisplayValue("Emma")).toBeInTheDocument();
  expect(screen.getByText(/Tout reste dans ce navigateur/)).toBeInTheDocument();
  expect(screen.getByText(/il manque sur Vercel : le stockage Blob et la variable ALBUM_PASSWORD/)).toBeInTheDocument();
  expect(screen.queryByText(/pas en ligne/)).not.toBeInTheDocument();
  await act(async () => {});
});
