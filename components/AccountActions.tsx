"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

export function AccountActions({ isDemo }: { isDemo: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  return (
    <div className="flex flex-wrap gap-2">
      <a className="btn-quiet" href="/api/me/export">Download my data</a>
      <button className="btn-danger" disabled={isDemo} title={isDemo ? "Demo accounts can't be deleted" : undefined} onClick={async () => {
        if (!confirm("Delete your account and everything in it: sessions, messages and check-ins? This can't be undone.")) return;
        try { await api("/api/me", "DELETE"); router.push("/"); router.refresh(); } catch (e) { setError((e as Error).message); }
      }}>Delete my account</button>
      {error && <p className="error w-full" role="alert">{error}</p>}
    </div>
  );
}
