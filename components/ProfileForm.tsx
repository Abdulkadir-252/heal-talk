"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

type Profile = { title: string; bio: string; specialties: string[]; languages: string[]; sessionPrice: number; yearsExperience: number };
const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function ProfileForm({ initial, readOnly }: { initial: Profile; readOnly: boolean }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      await api("/api/me/profile", "PUT", {
        title: f.get("title"), bio: f.get("bio"), specialties: list(String(f.get("specialties"))), languages: list(String(f.get("languages"))),
        sessionPrice: Number(f.get("sessionPrice")), yearsExperience: Number(f.get("yearsExperience")),
      });
      setMsg({ ok: true, text: "Profile saved." });
      router.refresh();
    } catch (err) { setMsg({ ok: false, text: (err as Error).message }); }
  }
  return (
    <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
      <fieldset disabled={readOnly} className="contents">
        <div><label className="label" htmlFor="title">Title</label><input className="field" id="title" name="title" defaultValue={initial.title} required /></div>
        <div><label className="label" htmlFor="yearsExperience">Years of practice</label><input className="field" id="yearsExperience" name="yearsExperience" type="number" min={0} max={60} defaultValue={initial.yearsExperience} required /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="bio">About you <span className="font-normal text-muted">(what patients read first; at least 20 characters)</span></label><textarea className="field" id="bio" name="bio" rows={4} minLength={20} defaultValue={initial.bio} required /></div>
        <div><label className="label" htmlFor="specialties">Can help with <span className="font-normal text-muted">(comma-separated)</span></label><input className="field" id="specialties" name="specialties" defaultValue={initial.specialties.join(", ")} required /></div>
        <div><label className="label" htmlFor="languages">Languages <span className="font-normal text-muted">(comma-separated)</span></label><input className="field" id="languages" name="languages" defaultValue={initial.languages.join(", ")} required /></div>
        <div><label className="label" htmlFor="sessionPrice">Price per 50-minute session (₺)</label><input className="field" id="sessionPrice" name="sessionPrice" type="number" min={0} defaultValue={initial.sessionPrice} required /></div>
        <div className="flex items-end"><button className="btn">Save profile</button></div>
      </fieldset>
      {msg && <p className={`sm:col-span-2 ${msg.ok ? "ok" : "error"}`} role="status">{msg.text}</p>}
    </form>
  );
}
