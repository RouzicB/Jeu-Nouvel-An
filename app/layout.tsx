import type { Metadata, Viewport } from "next";
import "@fontsource/young-serif";
import "@fontsource/covered-by-your-grace";
import "@fontsource/courier-prime";
import "./globals.css";

export const metadata: Metadata = {
  // Chaque jeu met son propre nom dans ses pages
  title: "Les jeux du Nouvel An",
  // Jeu privé entre amis : inutile de le retrouver sur Google
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#8c1f35" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
