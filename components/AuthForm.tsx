"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [role, setRole] = useState<"PATIENT" | "PSYCHOLOGIST">("PATIENT");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : { ...form, role };
      const res = await api<{ role: string }>(`/api/auth/${mode}`, "POST", body);
      router.push(res.role === "ADMIN" ? "/admin" : mode === "register" && res.role === "PSYCHOLOGIST" ? "/settings" : "/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {mode === "register" && (
        <fieldset>
          <legend className="label">I am joining as</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["PATIENT", "PSYCHOLOGIST"] as const).map((r) => (
              <label key={r} className={`cursor-pointer rounded-lg border px-3 py-2 text-center font-semibold ${role === r ? "border-pine bg-mist text-pine-dark" : "border-line bg-white"}`}>
                <input type="radio" name="roleChoice" className="sr-only" checked={role === r} onChange={() => setRole(r)} />
                {r === "PATIENT" ? "Someone seeking support" : "A psychologist"}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {mode === "register" && (
        <div><label className="label" htmlFor="name">Name</label><input className="field" id="name" name="name" required minLength={2} autoComplete="name" /></div>
      )}
      <div><label className="label" htmlFor="email">Email</label><input className="field" id="email" name="email" type="email" required autoComplete="email" /></div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="field" id="password" name="password" type="password" required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "register" && <p className="mt-1 text-sm text-muted">At least 10 characters.</p>}
      </div>
      {mode === "register" && role === "PSYCHOLOGIST" && (
        <>
          <div><label className="label" htmlFor="title">Professional title</label><input className="field" id="title" name="title" required placeholder="Clinical Psychologist" /></div>
          <div>
            <label className="label" htmlFor="licenseNumber">Licence number</label>
            <input className="field" id="licenseNumber" name="licenseNumber" required />
            <p className="mt-1 text-sm text-muted">An admin checks it before your profile appears to patients.</p>
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button>
      <p className="text-center text-sm text-muted">
        {mode === "login" ? <>New here? <Link className="text-pine underline" href="/register">Create an account</Link></> : <>Have an account? <Link className="text-pine underline" href="/login">Sign in</Link></>}
      </p>
    </form>
  );
}
