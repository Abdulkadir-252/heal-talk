"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

const LANGUAGES = ["", "Turkish", "English", "Arabic", "Somali", "Kurdish", "Russian", "German"];

export function AccountForm({ initial, readOnly }: { initial: { name: string; phone: string | null; language: string | null }; readOnly: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [language, setLanguage] = useState(initial.language ?? "");
  const [state, setState] = useState<{ busy?: boolean; ok?: string; error?: string }>({});

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setState({ busy: true });
    try {
      await api("/api/me/account", "PUT", { name, phone, language });
      setState({ ok: "Saved." });
      router.refresh();
    } catch (err) {
      setState({ error: (err as Error).message });
    }
  }

  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-3">
      <label className="flex flex-col text-sm">Name
        <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required disabled={readOnly} autoComplete="name" />
      </label>
      <label className="flex flex-col text-sm">Phone (optional)
        <input className="field mt-1" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} disabled={readOnly} autoComplete="tel" placeholder="+90 5xx xxx xx xx" />
      </label>
      <label className="flex flex-col text-sm">Preferred session language
        <select className="field mt-1" value={language} onChange={(e) => setLanguage(e.target.value)} disabled={readOnly}>
          {LANGUAGES.map((l) => <option key={l} value={l}>{l || "No preference"}</option>)}
        </select>
      </label>
      <div className="flex items-center gap-3 sm:col-span-3">
        <button className="btn" disabled={readOnly || state.busy}>Save profile</button>
        {state.ok && <p className="ok" role="status">{state.ok}</p>}
        {state.error && <p className="error" role="alert">{state.error}</p>}
      </div>
      <p className="text-sm text-muted sm:col-span-3">Only you and Heal Talk's administrators can see your phone number.</p>
    </form>
  );
}
