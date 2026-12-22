import { redirect } from "next/navigation";
import { AccountActions } from "@/components/AccountActions.tsx";
import { AccountForm } from "@/components/AccountForm.tsx";
import { AvailabilityEditor } from "@/components/AvailabilityEditor.tsx";
import { PhotoUpload } from "@/components/PhotoUpload.tsx";
import { ProfileForm } from "@/components/ProfileForm.tsx";
import { getSessionUser } from "@/lib/auth.ts";
import { prisma } from "@/lib/db.ts";
import { photoUrl } from "@/lib/photo.ts";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const me = await getSessionUser();
  if (!me) redirect("/login");
  const profile = me.role === "PSYCHOLOGIST"
    ? await prisma.psychologistProfile.findUniqueOrThrow({ where: { userId: me.id }, include: { availability: { orderBy: [{ weekday: "asc" }, { startMinute: "asc" }] } } })
    : null;
  const account = await prisma.user.findUniqueOrThrow({ where: { id: me.id }, select: { name: true, phone: true, language: true } });
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">{profile ? "Profile and hours" : "Your profile"}</h1>
      {me.isDemo && !profile && <p className="ok">You're viewing a demo account. Create your own account to edit a profile.</p>}
      <section className="panel"><h2 className="mb-4 text-xl font-bold">About you</h2><AccountForm initial={account} readOnly={me.isDemo} /></section>
      {me.isDemo && profile && <p className="ok">You're viewing the demo psychologist. Create your own account to edit a profile.</p>}
      {profile && (
        <>
          <section className="panel"><h2 className="mb-4 text-xl font-bold">Profile photo</h2><PhotoUpload name={me.name} initialUrl={photoUrl(me.id, profile.photoUpdatedAt)} readOnly={me.isDemo} /></section>
          <section className="panel"><h2 className="mb-4 text-xl font-bold">Public profile</h2><ProfileForm initial={profile} readOnly={me.isDemo} /></section>
          <section className="panel"><h2 className="mb-4 text-xl font-bold">Weekly hours</h2>
            <AvailabilityEditor initial={profile.availability.map(({ weekday, startMinute, endMinute }) => ({ weekday, startMinute, endMinute }))} readOnly={me.isDemo} />
          </section>
        </>
      )}
      <section className="panel">
        <h2 className="mb-1 text-xl font-bold">Your data</h2>
        <p className="mb-3 text-muted">Signed in as {me.email}. Download a copy of everything Heal Talk stores about you, or delete your account for good.</p>
        <AccountActions isDemo={me.isDemo} />
      </section>
    </div>
  );
}
