"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

export function AdminAction({ url, body, label, danger }: { url: string; body: unknown; label: string; danger?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button className={danger ? "btn-danger px-3 py-1 text-sm" : "btn px-3 py-1 text-sm"} onClick={async () => {
        setError("");
        try { await api(url, "PATCH", body); router.refresh(); } catch (e) { setError((e as Error).message); }
      }}>{label}</button>
      {error && <span className="mt-1 max-w-56 text-xs text-alert" role="alert">{error}</span>}
    </span>
  );
}
