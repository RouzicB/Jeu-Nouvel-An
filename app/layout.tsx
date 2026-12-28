import type { Metadata, Viewport } from "next";
import "@fontsource/young-serif";
import "@fontsource/covered-by-your-grace";
import "@fontsource/courier-prime";
import "./globals.css";
import Providers from "./components/Providers";
import { site } from "./data/site";

export const metadata: Metadata = {
  title: { default: site.name, template: `%s, ${site.name}` },
  // Jeu privé entre amis : inutile de le retrouver sur Google
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#8c1f35" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
