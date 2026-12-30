import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhoneGame from "@/app/cest-qui/components/jouer/PhoneGame";
import type { RoomView, Screen } from "@/app/cest-qui/types";

const alice = { id: "a", name: "Alice" };
const bob = { id: "b", name: "Bob" };
const photo: Extract<Screen, { kind: "photo" }> = { kind: "photo", number: 1, total: 2, photo: "p1", turn: "0:0", clock: { base: 0, since: 0 }, buzz: null, misses: 0, missed: null };
const guest: RoomView = { code: "BCDF", rev: 1, now: 0, slide: 1, slideCount: 6, duration: 30, players: [bob], screen: photo, me: null };
const joined: RoomView = { ...guest, rev: 2, players: [bob, alice], me: { ...alice, points: 0, blockedUntil: 0 } };

const answer = (data: unknown, status = 200) => ({ ok: status < 400, status, json: async () => data });

/** Un téléphone qui a déjà rejoint, devant cette slide ; `onBuzz` : ce que le serveur répond au buzzer */
function phone(view: RoomView, onBuzz: () => unknown = () => answer(view)) {
  localStorage.setItem("cestqui-joueur-BCDF", "a.secret");
  const fetchMock = jest.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith("/buzz")) return onBuzz();
    // À jour : la requête suivante reste ouverte
    if (url.includes("depuis=")) return new Promise((_, reject) => init.signal?.addEventListener("abort", () => reject(new Error("fin"))));
    return answer(view);
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  render(<PhoneGame code="BCDF" />);
  return () => fetchMock.mock.calls.filter(([url]) => url.endsWith("/buzz")).map(([, init]) => init);
}

afterEach(() => localStorage.clear());

test("rejoindre avec un prénom fait apparaître le buzzer", async () => {
  const user = userEvent.setup();
  global.fetch = jest.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith("/joueurs")) return answer({ token: "a.secret", view: joined });
    return answer((init.headers as Record<string, string>)["x-joueur"] ? joined : guest);
  }) as unknown as typeof fetch;
  render(<PhoneGame code="BCDF" />);
  await user.type(await screen.findByLabelText(/prénom/), "Alice");
  await user.click(screen.getByRole("button", { name: "Entrer dans la partie" }));
  expect(await screen.findByRole("button", { name: /Buzz/ })).toBeInTheDocument();
});

test("buzzer : un seul envoi, et la parole est prise", async () => {
  const user = userEvent.setup();
  const sent = phone(joined, () => answer({ ...joined, rev: 3, screen: { ...photo, buzz: alice, clock: { base: 900, since: null } } }));
  await user.click(await screen.findByRole("button", { name: /Buzz/ }));
  expect(await screen.findByText("À toi !")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Buzz/ })).not.toBeInTheDocument();
  expect(sent()).toHaveLength(1);
  expect(sent()[0].headers).toMatchObject({ "x-joueur": "a.secret" });
  expect(JSON.parse(sent()[0].body as string)).toEqual({ turn: "0:0" });
});

test("quelqu'un d'autre a buzzé : plus de bouton", async () => {
  phone({ ...joined, screen: { ...photo, buzz: bob } });
  expect(await screen.findByText("Bob a buzzé")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("après une mauvaise réponse, 3 secondes de décompte, puis le buzzer revient", async () => {
  jest.useFakeTimers();
  try {
    // La montre du serveur n'est pas celle du téléphone
    phone({ ...joined, now: 50_000, me: { ...joined.me!, blockedUntil: 53_000 }, screen: { ...photo, turn: "0:1", misses: 1, missed: "a" } });
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(screen.getByText("Raté !")).toBeInTheDocument();
    for (const second of ["3", "2", "1"]) {
      expect(screen.getByText(second)).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      await act(() => jest.advanceTimersByTimeAsync(1_000));
    }
    expect(screen.getByRole("button", { name: /Buzz/ })).toBeInTheDocument();
    expect(screen.getByText("Tu peux retenter ta chance.")).toBeInTheDocument();
  } finally {
    jest.useRealTimers();
  }
});

test("quelqu'un d'autre s'est trompé : mon buzzer n'attend pas", async () => {
  phone({ ...joined, screen: { ...photo, turn: "0:1", misses: 1, missed: "b" } });
  expect(await screen.findByRole("button", { name: /Buzz/ })).toBeInTheDocument();
});

test("un refus du serveur s'affiche, et le buzzer reste utilisable", async () => {
  const user = userEvent.setup();
  phone(joined, () => answer({ error: "Trop tard, la réponse est tombée." }, 409));
  await user.click(await screen.findByRole("button", { name: /Buzz/ }));
  expect(await screen.findByText("Trop tard, la réponse est tombée.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /Buzz/ })).toHaveAttribute("aria-disabled", "false");
});
