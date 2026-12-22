export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-3xl font-bold">Privacy</h1>
      <p>Heal Talk is a portfolio project. Please don't enter real health information on this demo site.</p>
      <h2 className="text-xl font-bold">What we store</h2>
      <p>Your name, email and a salted bcrypt hash of your password (never the password itself); the sessions you book; your messages; and your mood check-ins.</p>
      <h2 className="text-xl font-bold">Who can see it</h2>
      <p>Messages and session notes are visible only to you and the psychologist involved. Admins see names, emails and account status, not message contents. Video goes directly between the two browsers and is never recorded or stored.</p>
      <h2 className="text-xl font-bold">The AI assistant</h2>
      <p>Assistant conversations are sent to Anthropic's Claude API to generate replies and aren't saved in Heal Talk's database.</p>
      <h2 className="text-xl font-bold">Your rights</h2>
      <p>Under KVKK and GDPR you can download all your data or delete your account at any time from Account settings.</p>
    </div>
  );
}
