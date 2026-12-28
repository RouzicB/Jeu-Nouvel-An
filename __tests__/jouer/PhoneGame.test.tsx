import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PhoneGame from "@/app/components/jouer/PhoneGame";
import type { RoomView } from "@/app/types";

const alice = { id: "a", name: "Alice" };
const bob = { id: "b", name: "Bob" };
const view: RoomView = {
  code: "BCDF",
  slide: 1,
  slideCount: 6,
  players: [bob],
  screen: { kind: "question", id: "retard", number: 1, total: 2, text: "Qui est le pire ?", voted: 0 },
  me: null,
};
const joined: RoomView = { ...view, players: [bob, alice], me: { ...alice, vote: null } };

test("rejoindre avec un prénom, puis voter", async () => {
  const user = userEvent.setup();
  const fetchMock = jest.fn(async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>;
    const data = url.endsWith("/joueurs")
      ? { token: "a.secret", view: joined }
      : url.endsWith("/votes")
        ? { ...joined, me: { ...alice, vote: "b" } }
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
