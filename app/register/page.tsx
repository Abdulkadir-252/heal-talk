import Image from "next/image";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { googleEnabled } from "@/lib/google.ts";

export const metadata = { title: "Create an account" };
export const dynamic = "force-dynamic";

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ as?: string }> }) {
  if (await getSessionUser()) redirect("/dashboard");
  const { as } = await searchParams;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-start">
      <div className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
        <h1 className="text-4xl font-bold">Create your account</h1>
        <p className="mb-7 mt-2 text-muted">It's free to join. Each psychologist sets their own session price, shown before you book.</p>
        <AuthForm mode="register" google={googleEnabled()} initialRole={as === "psychologist" ? "PSYCHOLOGIST" : "PATIENT"} />
        <p className="mt-6 text-sm text-muted">
          By creating an account you agree to how we handle your data, described on our <a className="underline" href="/privacy">privacy page</a>. Only you and your psychologist can read your messages.
        </p>
      </div>
      <div className="arch relative hidden aspect-[4/5] max-w-md bg-sage lg:block">
        <Image src="/media/quiet-room.webp" alt="" fill sizes="40vw" className="object-cover" />
      </div>
    </div>
  );
}
