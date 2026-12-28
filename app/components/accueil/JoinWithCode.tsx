"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "../ui/Button";

/** Pour les téléphones qui ne lisent pas le QR code */
export default function JoinWithCode() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (code.length === 4) router.push(`/jouer/${code}`);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label htmlFor="code">Tu as déjà un code ?</label>
      <div className="flex gap-2">
        <input
          id="code"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="h-14 w-32 border-b-2 border-encre bg-white pt-1 text-center text-2xl tracking-widest"
        />
        <button type="submit" disabled={code.length !== 4} className={buttonClass}>
          Rejoindre
        </button>
      </div>
    </form>
  );
}
