import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm.tsx";
import { DemoButtons } from "@/components/DemoButtons.tsx";
import { getSessionUser } from "@/lib/auth.ts";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-2">
      <section className="panel">
        <h1 className="mb-4 text-3xl font-bold">Welcome back</h1>
        <AuthForm mode="login" />
      </section>
      <section>
        <h2 className="mb-1 text-xl font-bold">Just looking around?</h2>
        <p className="mb-4 text-muted">Open a demo account in one click. The demo psychologists are fictional, and demo data resets on every deploy.</p>
        <DemoButtons />
        <p className="mt-4 text-sm text-muted">To try a video session, sign in as the patient in one browser and as the psychologist in a private window, then press “Start a test session now”.</p>
      </section>
    </div>
  );
}
