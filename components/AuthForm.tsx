"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/fetcher.ts";

type Role = "PATIENT" | "PSYCHOLOGIST";

function GoogleButton({ label }: { label: string }) {
  // A plain link: the server starts the sign-in and sends the browser to Google.
  return (
    <a href="/api/auth/google" className="btn-quiet w-full py-3">
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      {label}
    </a>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-sm text-muted" aria-hidden="true">
      <span className="h-px flex-1 bg-line" />or use your email<span className="h-px flex-1 bg-line" />
    </div>
  );
}

export function AuthForm({ mode, google, initialRole = "PATIENT", initialError = "" }: {
  mode: "login" | "register"; google: boolean; initialRole?: Role; initialError?: string;
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);
  const [applied, setApplied] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    try {
      const body = mode === "login" ? { email: form.email, password: form.password } : { ...form, role };
      const res = await api<{ role: string; pending?: boolean }>(`/api/auth/${mode}`, "POST", body);
      if (res.pending) {
        setApplied(true);
        return;
      }
      router.push(res.role === "ADMIN" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (applied) {
    return (
      <div className="space-y-4" role="status">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-mist" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#24574c" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </div>
        <h2 className="text-2xl font-bold">Application received</h2>
        <p>Thank you. Our team will check your licence number. Once your application is approved, you can sign in with this email (or with Google, if it's a Gmail address) to write your profile and set your hours.</p>
        <Link href="/" className="btn-quiet">Back to the home page</Link>
      </div>
    );
  }

  const asPsychologist = mode === "register" && role === "PSYCHOLOGIST";
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {mode === "register" && (
        <fieldset>
          <legend className="label">I'm joining as</legend>
          <div className="grid grid-cols-2 gap-2 rounded-full bg-mist p-1">
            {(["PATIENT", "PSYCHOLOGIST"] as const).map((r) => (
              <label key={r} className={`cursor-pointer rounded-full px-3 py-2 text-center text-[0.95rem] font-semibold transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lilac ${role === r ? "bg-white text-pine-dark shadow-sm" : "text-muted hover:text-ink"}`}>
                <input type="radio" name="roleChoice" className="sr-only" checked={role === r} onChange={() => setRole(r)} />
                {r === "PATIENT" ? "Someone seeking support" : "A psychologist"}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {google && !asPsychologist && (
        <>
          <GoogleButton label={mode === "login" ? "Continue with Google" : "Sign up with Google"} />
          <Divider />
        </>
      )}

      {mode === "register" && (
        <div><label className="label" htmlFor="name">Full name</label><input className="field" id="name" name="name" required minLength={2} autoComplete="name" /></div>
      )}
      <div><label className="label" htmlFor="email">Email</label><input className="field" id="email" name="email" type="email" required autoComplete="email" /></div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="field" id="password" name="password" type="password" required minLength={mode === "register" ? 10 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />
        {mode === "register" && <p className="mt-1 text-sm text-muted">At least 10 characters.</p>}
      </div>
      {asPsychologist && (
        <>
          <div><label className="label" htmlFor="title">Professional title</label><input className="field" id="title" name="title" required placeholder="Clinical Psychologist" /></div>
          <div>
            <label className="label" htmlFor="licenseNumber">Licence number</label>
            <input className="field" id="licenseNumber" name="licenseNumber" required />
            <p className="mt-1 text-sm text-muted">Our team checks it before you can sign in or appear to patients.</p>
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn w-full py-3" disabled={busy}>
        {busy ? "Please wait…" : mode === "login" ? "Sign in" : asPsychologist ? "Send my application" : "Create account"}
      </button>
      <p className="text-center text-sm text-muted">
        {mode === "login"
          ? <>New here? <Link className="font-semibold text-pine underline" href="/register">Create an account</Link></>
          : <>Have an account? <Link className="font-semibold text-pine underline" href="/login">Sign in</Link></>}
      </p>
    </form>
  );
}
