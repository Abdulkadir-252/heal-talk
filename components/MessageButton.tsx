"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

export function MessageButton({ withUserId, label = "Send a message" }: { withUserId: string; label?: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <>
      <button className="btn-quiet" onClick={async () => {
        try {
          const { id } = await api<{ id: string }>("/api/conversations", "POST", { withUserId });
          router.push(`/messages/${id}`);
        } catch (e) { setError((e as Error).message); }
      }}>{label}</button>
      {error && <p className="error mt-2" role="alert">{error}</p>}
    </>
  );
}
