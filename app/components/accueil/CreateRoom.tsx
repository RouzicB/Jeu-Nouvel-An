"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { call } from "../../lib/client";
import { hostStorage, store } from "../../lib/useStored";
import Button from "../ui/Button";

export default function CreateRoom() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const { code, hostKey } = await call<{ code: string; hostKey: string }>("", { method: "POST" });
      store(hostStorage(code), hostKey);
      router.push(`/presentation/${code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-3">
      <Button onClick={create} disabled={busy}>{busy ? "On prépare la salle…" : "Lancer la soirée"}</Button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
