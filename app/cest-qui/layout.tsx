import type { Metadata } from "next";
import { site } from "./data/site";

export const metadata: Metadata = {
  title: { default: site.name, template: `%s, ${site.name}` },
  description: "Une photo en gros pixels, un buzzer dans chaque poche",
};

export default function CestQuiLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
