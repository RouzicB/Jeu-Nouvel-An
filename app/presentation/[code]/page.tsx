import type { Metadata } from "next";
import Presentation from "../../components/presentation/Presentation";
import QrCode from "../../components/ui/QrCode";
import { publicOrigin } from "../../lib/join-url";

export const metadata: Metadata = { title: "Présentation" };

/** L'écran du salon : la télé ou l'ordinateur branché au projecteur */
export default async function PresentationPage({ params }: Readonly<{ params: Promise<{ code: string }> }>) {
  const code = (await params).code.toUpperCase();
  const origin = await publicOrigin();
  return <Presentation code={code} address={new URL(origin).host} qr={<QrCode value={`${origin}/jouer/${encodeURIComponent(code)}`} />} />;
}
