import { act, fireEvent, render, screen } from "@testing-library/react";
import Film, { WAIT } from "@/app/cest-qui/components/scrap/Film";

const play = jest.fn();
beforeEach(() => {
  jest.useFakeTimers();
  play.mockReset();
  HTMLMediaElement.prototype.play = play;
});
afterEach(() => jest.useRealTimers());

test("la vidéo laisse le temps de lire la réponse, puis part toute seule", async () => {
  play.mockResolvedValue(undefined);
  render(<Film src="blob:film" />);
  await act(() => jest.advanceTimersByTimeAsync(WAIT - 100));
  expect(play).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTimeAsync(200));
  expect(play).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("si le navigateur refuse le son, un bouton la lance", async () => {
  play.mockRejectedValueOnce(new Error("NotAllowedError")).mockResolvedValue(undefined);
  render(<Film src="blob:film" />);
  await act(() => jest.advanceTimersByTimeAsync(WAIT + 100));
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Lancer la vidéo" })));
  expect(play).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("on passe à la photo suivante avant la fin de l'attente : la vidéo ne part pas", async () => {
  const { unmount } = render(<Film src="blob:film" />);
  unmount();
  await act(() => jest.advanceTimersByTimeAsync(WAIT * 2));
  expect(play).not.toHaveBeenCalled();
});
