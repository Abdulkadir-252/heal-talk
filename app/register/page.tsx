import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm.tsx";
import { getSessionUser } from "@/lib/auth.ts";

export const metadata = { title: "Create an account" };

export default async function RegisterPage() {
  if (await getSessionUser()) redirect("/dashboard");
  return (
    <section className="panel mx-auto max-w-md">
      <h1 className="mb-1 text-3xl font-bold">Create your account</h1>
      <p className="mb-5 text-muted">It's free to join. Each psychologist sets their own session price.</p>
      <AuthForm mode="register" />
    </section>
  );
}
