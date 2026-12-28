import type { Metadata } from "next";
import PhoneGame from "../../components/jouer/PhoneGame";

export const metadata: Metadata = { title: "Jouer" };

/** Page ouverte par le QR code */
export default async function PlayPage({ params }: Readonly<{ params: Promise<{ code: string }> }>) {
  return <PhoneGame code={(await params).code.toUpperCase()} />;
}
