import Image from "next/image";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm.tsx";
import { DemoButtons } from "@/components/DemoButtons.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { googleEnabled } from "@/lib/google.ts";
import { GOOGLE_ERRORS, type GoogleError } from "@/lib/googleAccount.ts";

export const metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const me = await getSessionUser();
  if (me) redirect(me.role === "ADMIN" ? "/admin" : "/dashboard");
  const { error } = await searchParams;
  // Only known codes are shown, so the address bar can't be used to put words on this page.
  const message = error && error in GOOGLE_ERRORS ? GOOGLE_ERRORS[error as GoogleError] : "";

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-start">
      <div className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
        <h1 className="text-4xl font-bold">Welcome back</h1>
        <p className="mb-7 mt-2 text-muted">Sign in to see your sessions and messages.</p>
        <AuthForm mode="login" google={googleEnabled()} initialError={message} />
        <section className="mt-10 rounded-2xl border border-dashed border-line p-5">
          <h2 className="text-lg font-bold">Just looking around?</h2>
          <p className="mb-4 mt-1 text-[0.95rem] text-muted">Try Heal Talk with a demo account. Demo accounts only see example psychologists and each other, never real people's data.</p>
          <DemoButtons />
        </section>
      </div>
      <div className="arch relative hidden aspect-[4/5] max-w-md bg-sage lg:block">
        <Image src="/media/reading-corner.webp" alt="" fill sizes="40vw" className="object-cover" />
      </div>
    </div>
  );
}
