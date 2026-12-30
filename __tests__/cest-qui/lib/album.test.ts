import { guessName } from "@/app/cest-qui/lib/album";

test("le nom du fichier sert de réponse quand il veut dire quelque chose", () => {
  expect(guessName("Emma Watson.jpg")).toBe("Emma Watson");
  expect(guessName("omar_sy.jpeg")).toBe("omar sy");
  expect(guessName("Zinédine-Zidane (2).webp")).toBe("Zinédine Zidane");
});

test.each(["IMG_2041.HEIC", "20261230_183000.jpg", "Capture d'écran.png", "WhatsApp Image 2026.jpeg", "téléchargement.jpg", "images (3).jpg", "unnamed.png"])("%s ne donne pas de nom", (file) => {
  expect(guessName(file)).toBe("");
});
