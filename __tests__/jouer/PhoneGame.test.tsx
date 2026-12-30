import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhoneGame from "@/app/components/jouer/PhoneGame";
import { squarePhoto } from "@/app/lib/photo";
import type { RoomView } from "@/app/types";

jest.mock("@/app/lib/photo", () => ({ squarePhoto: jest.fn() }));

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

describe("photo ou émoji à l'inscription", () => {
  const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
  const sent = () => (global.fetch as jest.Mock).mock.calls.filter(([url]) => url.endsWith("/joueurs")).map(([, init]) => JSON.parse(init.body));
  const enter = async () => {
    const user = userEvent.setup();
    global.fetch = jest.fn(async (url: string) => ({ ok: true, status: 200, json: async () => (url.endsWith("/joueurs") ? { token: "a.secret", view: joined } : view) })) as unknown as typeof fetch;
    render(<PhoneGame code="BCDF" />);
    await user.type(await screen.findByLabelText(/prénom/), "Alice");
    return { user, go: () => user.click(screen.getByRole("button", { name: "Entrer dans la partie" })) };
  };

  test("facultatif", async () => {
    const { go } = await enter();
    await go();
    expect(sent()).toEqual([{ name: "Alice", avatar: null }]);
  });

  test("« OK » sur le clavier n'entre pas dans la partie : il reste à choisir sa tête", async () => {
    const { user } = await enter();
    await user.keyboard("{Enter}");
    expect(sent()).toEqual([]);
  });

  test("un émoji de la grille, puis un autre derrière le « + »", async () => {
    // Comme dans les navigateurs récents ; jsdom ne l'a pas
    Element.prototype.scrollIntoView = jest.fn(() => Promise.resolve()) as never;
    const { user, go } = await enter();
    await user.click(screen.getByRole("button", { name: "🦆" }));
    expect(screen.getByRole("button", { name: "🦆" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Tous les émojis" }));
    await user.click(screen.getByRole("button", { name: "À manger, à boire" }));
    await user.click(screen.getByRole("button", { name: "🥑" }));
    // La palette se referme, et le choix prend la place du « + »
    expect(screen.queryByRole("button", { name: "À manger, à boire" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "🥑, choisir un autre émoji" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "🦆" })).toHaveAttribute("aria-pressed", "false");
    await go();
    expect(sent()).toEqual([{ name: "Alice", avatar: "🥑" }]);
  });

  test("une photo remplace l'émoji ; illisible, elle est signalée", async () => {
    const { user, go } = await enter();
    const file = new File(["x"], "moi.jpg", { type: "image/jpeg" });
    await user.click(screen.getByRole("button", { name: "🦆" }));
    jest.mocked(squarePhoto).mockRejectedValueOnce(new Error("Cette image ne s'ouvre pas."));
    await user.upload(screen.getByLabelText("Mettre une photo"), file);
    expect(await screen.findByRole("alert")).toHaveTextContent("ne s'ouvre pas");
    jest.mocked(squarePhoto).mockResolvedValueOnce(JPEG);
    await user.upload(screen.getByLabelText("Mettre une photo"), file);
    expect(await screen.findByLabelText("Autre photo")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await go();
    expect(sent()).toEqual([{ name: "Alice", avatar: JPEG }]);
  });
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

describe("fin de partie : un mot pour qui a gagné le plus de questions", () => {
  const prizes = Array.from({ length: 21 }, (_, i) => ({ prize: `Prix ${i}`, names: "Alice" }));
  const ending = (ids: string[]) =>
    playing(async () => {}, { ...joined, screen: { kind: "final", prizes, champions: { ids, names: "peu importe", count: 7 } } });

  const photo = () => document.querySelector('img[src*="trophee"]');

  test("la palme, avec le trophée et le score", async () => {
    ending(["a"]);
    expect(await screen.findByRole("heading", { name: /La palme, c.est toi/ })).toBeInTheDocument();
    expect(screen.getByText(/^7 prix sur 21/)).toBeInTheDocument();
    expect(photo()).toBeInTheDocument();
  });

  test("à égalité, l'autre est cité", async () => {
    ending(["b", "a"]);
    expect(await screen.findByText(/^7 prix sur 21, à égalité avec Bob\./)).toBeInTheDocument();
  });

  test("les autres gardent le message habituel", async () => {
    ending(["b"]);
    expect(await screen.findByRole("heading", { name: /Bonne année/ })).toBeInTheDocument();
    expect(screen.queryByText(/La palme/)).not.toBeInTheDocument();
    expect(photo()).not.toBeInTheDocument();
  });
});
