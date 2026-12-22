"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

export function DemoSessionButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div>
      <button className="btn" onClick={async () => {
        try { const { id } = await api<{ id: string }>("/api/appointments/demo-now", "POST"); router.push(`/session/${id}`); }
        catch (e) { setError((e as Error).message); }
      }}>Start a test session now</button>
      {error && <p className="error mt-2" role="alert">{error}</p>}
    </div>
  );
}
