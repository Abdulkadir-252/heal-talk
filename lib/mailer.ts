// Sends email through Resend's HTTP API when RESEND_API_KEY and MAIL_FROM are set.
// Without them, email is skipped and people still get the in-app notification.
// Email is best effort: a failure is logged and never blocks a booking.

export function emailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);
}

/** Addresses that can't receive mail: seeded demo users (healtalk.app, not ours) and reserved example domains. */
export function isDeliverable(email: string): boolean {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  return Boolean(domain) && !/(^|\.)(example|test|invalid|localhost)$/.test(domain) && !domain.endsWith("example.com") && domain !== "healtalk.app";
}

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function sendEmail(to: string, subject: string, text: string, link?: string): Promise<boolean> {
  if (!emailEnabled() || !isDeliverable(to)) return false;
  const base = process.env.APP_URL?.replace(/\/$/, "");
  const url = link && base ? `${base}${link}` : null;
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1d2b28">
<p>${escapeHtml(text).replace(/\n/g, "<br>")}</p>
${url ? `<p><a href="${escapeHtml(url)}" style="background:#24574c;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Open Heal Talk</a></p>` : ""}
<p style="color:#5b6b67;font-size:13px">You're getting this because you have a Heal Talk account. Heal Talk is not an emergency service: in danger, call 112.</p></div>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text: url ? `${text}\n\n${url}` : text, html }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("email failed", res.status, (await res.text()).slice(0, 200));
    return res.ok;
  } catch (err) {
    console.error("email failed", (err as Error).message);
    return false;
  }
}
