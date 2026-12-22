"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

const ROLES = [
  { role: "patient", label: "Try as a patient", hint: "Book, message, check in, use the assistant" },
  { role: "psychologist", label: "Try as a psychologist", hint: "Dr. Elif Arslan's schedule and inbox" },
  { role: "admin", label: "Try as an admin", hint: "Verification queue and users (read-only)" },
] as const;

export function DemoButtons() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  return (
    <div className="space-y-2">
      {ROLES.map((r) => (
        <button
          key={r.role}
          className="btn-quiet w-full flex-col items-start text-left"
          disabled={busy !== null}
          onClick={async () => {
            setBusy(r.role);
            setError("");
            try {
              const { role } = await api<{ role: string }>("/api/auth/demo", "POST", { role: r.role });
              router.push(role === "ADMIN" ? "/admin" : "/dashboard");
              router.refresh();
            } catch (e) {
              setError((e as Error).message);
              setBusy(null);
            }
          }}
        >
          <span>{busy === r.role ? "Signing in…" : r.label}</span>
          <span className="text-sm font-normal text-muted">{r.hint}</span>
        </button>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
