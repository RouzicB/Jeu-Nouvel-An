/** Les sons de la télé, fabriqués par le navigateur : aucun fichier à charger */
let context: AudioContext | undefined;

/** Une note : fréquence en Hz, départ et durée en secondes. `to` : la note glisse jusque-là. */
function note(ctx: AudioContext, type: OscillatorType, from: number, at: number, length: number, volume: number, to = from) {
  const start = ctx.currentTime + at;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}

const scores = {
  buzz: (ctx: AudioContext) => {
    note(ctx, "square", 180, 0, 0.45, 0.16);
    note(ctx, "sawtooth", 121, 0, 0.45, 0.16);
  },
  right: (ctx: AudioContext) => [523, 659, 784, 1047].forEach((hz, i) => note(ctx, "triangle", hz, i * 0.09, 0.4, 0.28)),
  wrong: (ctx: AudioContext) => note(ctx, "sawtooth", 210, 0, 0.6, 0.16, 70),
};

/** Le navigateur reste muet tant que personne n'a cliqué ni appuyé sur une touche dans la page */
export function play(sound: keyof typeof scores) {
  try {
    context ??= new AudioContext();
    void context.resume();
    scores[sound](context);
  } catch {
    // Pas de son : le jeu continue
  }
}
