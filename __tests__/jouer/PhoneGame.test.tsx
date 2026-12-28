import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhoneGame from "@/app/components/jouer/PhoneGame";
import type { RoomView } from "@/app/types";

const alice = { id: "a", name: "Alice" };
const bob = { id: "b", name: "Bob" };
const view: RoomView = {
  code: "BCDF",
  rev: 1,
  slide: 1,
  slideCount: 6,
  players: [bob],
  screen: { kind: "question", id: "retard", number: 1, total: 2, text: "Qui est le pire ?", voted: 0 },
  me: null,
};
const joined: RoomView = { ...view, rev: 2, players: [bob, alice], me: { ...alice, vote: null } };

afterEach(() => localStorage.clear());

test("rejoindre avec un prénom, puis voter", async () => {
  const user = userEvent.setup();
  const fetchMock = jest.fn(async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    const data = url.endsWith("/joueurs")
      ? { token: "a.secret", view: joined }
      : url.endsWith("/votes")
        ? { ...joined, rev: 3, me: { ...alice, vote: "b" } }
        : headers["x-joueur"] ? joined : view;
    return { ok: true, status: 200, json: async () => data };
  });
  global.fetch = fetchMock as unknown as typeof fetch;

  render(<PhoneGame code="BCDF" />);
  await user.type(await screen.findByLabelText(/prénom/), "Alice");
  await user.click(screen.getByRole("button", { name: "Entrer dans la partie" }));
  await user.click(await screen.findByRole("button", { name: "Bob" }));

  expect(await screen.findByText(/C'est voté/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Bob" })).toHaveAttribute("aria-pressed", "true");
  const sent = fetchMock.mock.calls.find(([url]) => url.endsWith("/votes"))![1];
  expect(sent.headers).toMatchObject({ "x-joueur": "a.secret" });
  expect(JSON.parse(sent.body as string)).toEqual({ target: "b" });
});

/** Alice a déjà rejoint ; `votes` répond aux envois, le reste du temps rien ne bouge */
function playing(votes: (target: string) => Promise<unknown>, state: RoomView = joined) {
  localStorage.setItem("quiestle-joueur-BCDF", "a.secret");
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith("/votes")) return votes(JSON.parse(init.body as string).target);
    if (url.includes("depuis")) return new Promise(() => {});
    return { ok: true, status: 200, json: async () => state };
  }) as unknown as typeof fetch;
  render(<PhoneGame code="BCDF" />);
}
const voted = (target: string, rev: number) => ({ ok: true, status: 200, json: async () => ({ ...joined, rev, me: { ...alice, vote: target } }) });

test("changer d'avis pendant l'envoi : le dernier choix gagne", async () => {
  const user = userEvent.setup();
  const sent: string[] = [];
  let arrive = () => {};
  playing(async (target) => {
    sent.push(target);
    if (sent.length === 1) await new Promise<void>((resolve) => (arrive = resolve));
    return voted(target, 2 + sent.length);
  });
  await user.click(await screen.findByRole("button", { name: "Bob" }));
  // Affiché sans attendre le serveur
  expect(screen.getByRole("button", { name: "Bob" })).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("button", { name: /Alice/ }));
  arrive();
  await waitFor(() => expect(sent).toEqual(["b", "a"]));
  expect(screen.getByRole("button", { name: /Alice/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Bob" })).toHaveAttribute("aria-pressed", "false");
});

test("un raté du réseau ne perd pas le vote", async () => {
  const user = userEvent.setup();
  let tries = 0;
  playing(async (target) => {
    if (++tries === 1) throw new TypeError("Failed to fetch");
    return voted(target, 3);
  });
  await user.click(await screen.findByRole("button", { name: "Bob" }));
  await waitFor(() => expect(tries).toBe(2));
  expect(screen.getByRole("button", { name: "Bob" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText(/C'est voté/)).toBeInTheDocument();
});

test("le téléphone ne dévoile pas le résultat avant la télé", async () => {
  playing(async () => {}, {
    ...joined,
    screen: { kind: "result", id: "retard", number: 1, total: 2, text: "Qui est le pire ?", ranking: [{ ...alice, votes: 1 }], votes: 1, winners: [alice], remark: "", aside: null },
  });
  expect(await screen.findByText("Les votes sont clos")).toBeInTheDocument();
  expect(screen.queryByText(/C.est toi/)).not.toBeInTheDocument();
  expect(await screen.findByText(/C.est toi/, {}, { timeout: 2500 })).toBeInTheDocument();
});
