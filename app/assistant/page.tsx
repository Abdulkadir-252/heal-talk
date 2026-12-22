import { redirect } from "next/navigation";
import { Assistant } from "@/components/Assistant.tsx";
import { getSessionUser } from "@/lib/auth.ts";

export const metadata = { title: "Wellbeing assistant" };

export default async function AssistantPage() {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  if (me.role !== "PATIENT") redirect("/dashboard");
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-1 text-3xl font-bold">Wellbeing assistant</h1>
      <p className="mb-4 text-muted">An AI companion for between sessions, powered by Claude. It isn't a therapist and can't diagnose. Your conversation isn't saved on Heal Talk.</p>
      <Assistant />
    </div>
  );
}
