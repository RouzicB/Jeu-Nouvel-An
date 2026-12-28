import { createSocket } from "node:dgram";
import { headers } from "next/headers";

/**
 * Adresse de cet ordinateur sur le Wi-Fi. « Connecter » une prise UDP n'envoie rien : le système choisit seulement
 * la carte réseau qu'il utiliserait pour sortir, ce qui écarte les cartes virtuelles (WSL, Docker…).
 */
function lanAddress(): Promise<string | null> {
  return new Promise((resolve) => {
    const socket = createSocket("udp4");
    const done = (address: string | null) => {
      socket.close();
      resolve(address);
    };
    socket.once("error", () => done(null));
    socket.connect(53, "1.1.1.1", () => done(socket.address().address));
  });
}

/** Adresse du site vue depuis un téléphone : « localhost » y désignerait le téléphone lui-même */
export async function publicOrigin(): Promise<string> {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, "");
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const url = new URL(`${list.get("x-forwarded-proto") ?? "http"}://${host}`);
  if (url.hostname === "localhost" || url.hostname === "127.0.0.1") url.hostname = (await lanAddress()) ?? url.hostname;
  return url.origin;
}
