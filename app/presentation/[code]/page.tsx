import type { Metadata } from "next";
import Presentation from "../../components/presentation/Presentation";
import Providers from "../../components/Providers";
import QrCode from "../../components/ui/QrCode";
import { site } from "../../data/site";
import { publicOrigin } from "../../lib/join-url";
import { getView } from "../../lib/room";

export const metadata: Metadata = { title: `Présentation, ${site.name}` };

/** L'écran du salon : la télé ou l'ordinateur branché au projecteur */
export default async function PresentationPage({ params }: Readonly<{ params: Promise<{ code: string }> }>) {
  const code = (await params).code.toUpperCase();
  const [origin, initial] = await Promise.all([publicOrigin(), getView(code, null).catch(() => null)]);
  return (
    <Providers>
      <Presentation code={code} address={new URL(origin).host} qr={<QrCode value={`${origin}/jouer/${encodeURIComponent(code)}`} />} initial={initial} />
    </Providers>
  );
}
