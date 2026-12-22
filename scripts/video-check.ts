// A real end-to-end video call: two separate Chromium browsers with fake cameras sign in as the
// demo patient and the demo psychologist, join the same room, and must see each other's video.
// Usage: BASE_URL=http://localhost:3000 node scripts/video-check.ts
import { chromium, type Browser, type Page } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const args = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"];

async function person(browser: Browser, role: "patient" | "psychologist"): Promise<Page> {
  const context = await browser.newContext({ permissions: ["camera", "microphone"], baseURL: BASE });
  const page = await context.newPage();
  const res = await page.request.post("/api/auth/demo", { data: { role } });
  if (!res.ok()) throw new Error(`demo sign-in failed for ${role}: ${res.status()}`);
  return page;
}

// PW_CHANNEL=chrome uses an installed Google Chrome instead of Playwright's own download.
const browser = await chromium.launch({ args, channel: process.env.PW_CHANNEL });
try {
  const patient = await person(browser, "patient");
  const psych = await person(browser, "psychologist");
  const res = await patient.request.post("/api/appointments/demo-now");
  const { id } = await res.json();

  await psych.goto(`/session/${id}`);
  await psych.getByText("Waiting for the other person to join").first().waitFor({ timeout: 20_000 });
  console.log("ok   psychologist is in the room and waiting");
  await patient.goto(`/session/${id}`);

  for (const [name, page] of [["patient", patient], ["psychologist", psych]] as const) {
    await page.locator('[data-status="connected"]').waitFor({ timeout: 30_000 }).catch(async (e) => {
      console.error(`${name} status:`, await page.locator("[data-status]").getAttribute("data-status"));
      throw e;
    });
    // The remote <video> must actually be playing frames from the other browser.
    await page.waitForFunction(() => {
      const v = document.querySelector<HTMLVideoElement>('video[aria-label$="\'s video"]');
      return !!v && v.readyState >= 2 && v.videoWidth > 0;
    }, null, { timeout: 30_000 });
    console.log(`ok   ${name} sees the other person's video`);
  }

  await patient.getByRole("button", { name: "Leave session" }).click();
  await psych.getByText("Waiting for the other person to join").first().waitFor({ timeout: 15_000 });
  console.log("ok   when the patient leaves, the psychologist is told and can wait for a rejoin");
  console.log("All video checks passed.");
} finally {
  await browser.close();
}
