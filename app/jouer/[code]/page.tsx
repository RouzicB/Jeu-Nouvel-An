import type { Metadata } from "next";
import PhoneGame from "../../components/jouer/PhoneGame";
import { site } from "../../data/site";
import { getView } from "../../lib/room";

export const metadata: Metadata = { title: `Jouer, ${site.name}` };

/** Page ouverte par le QR code */
export default async function PlayPage({ params }: Readonly<{ params: Promise<{ code: string }> }>) {
  const code = (await params).code.toUpperCase();
  // L'état arrive avec la page : le prénom peut être tapé sans attendre un aller-retour de plus
  return <PhoneGame code={code} initial={await getView(code, null).catch(() => null)} />;
}
