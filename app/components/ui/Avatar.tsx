import Image from "next/image";
import type { Player } from "../../types";

/** La tête d'une personne : sa photo, son émoji, ou à défaut son initiale. Sa taille vient de `className`. */
export default function Avatar({ player: { name, emoji, photo }, className = "" }: { player: Omit<Player, "id">; className?: string }) {
  return (
    // Décoratif : le prénom est toujours écrit à côté
    <span aria-hidden className={`@container block aspect-square shrink-0 ${className}`}>
      {photo ? (
        <Image src={photo} alt="" width={320} height={320} loading="eager" draggable={false} className="size-full rounded-full object-cover" />
      ) : (
        <span className={`grid size-full place-items-center leading-none ${emoji ? "text-[80cqw]" : "rounded-full bg-current/12"}`}>
          {emoji ?? <span className="font-titre text-[52cqw]">{Array.from(name.trim())[0]?.toUpperCase() ?? "?"}</span>}
        </span>
      )}
    </span>
  );
}
