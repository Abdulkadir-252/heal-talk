export const metadata = { title: "Get help now" };

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Get help now</h1>
      <div className="rounded-xl border-2 border-alert bg-alert-soft p-5">
        <p className="text-lg font-bold text-alert">If you might harm yourself or someone else, or you're in danger, call 112 now.</p>
        <p className="mt-1">112 is Turkey's free emergency number for police, ambulance and fire, any time of day. Outside Turkey, call your local emergency number.</p>
        <a className="btn mt-3 bg-alert hover:bg-alert" href="tel:112">Call 112</a>
      </div>
      <section className="panel space-y-2">
        <h2 className="text-xl font-bold">While you wait for help</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Tell someone near you how you feel, or call a person you trust, and ask them to stay with you.</li>
          <li>Move away from anything you could use to hurt yourself.</li>
          <li>Breathe slowly: in for 4 seconds, hold for 4, out for 4, hold for 4.</li>
          <li>Go to the nearest hospital emergency department (acil servis) if you can do so safely.</li>
        </ul>
      </section>
      <p className="text-muted">Heal Talk connects you with psychologists for scheduled sessions. It isn't a crisis service, and messages may not be answered quickly.</p>
    </div>
  );
}
