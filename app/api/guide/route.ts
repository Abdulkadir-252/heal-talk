import Anthropic from "@anthropic-ai/sdk";
import { getSessionUser } from "@/lib/auth.ts";
import { CRISIS_MESSAGE, detectCrisis } from "@/lib/crisis.ts";
import { GUIDE_MODEL, guideReply, guideSystem } from "@/lib/guide.ts";
import { guideDirectory } from "@/lib/guideDirectory.ts";
import { clientIp, HttpError, parseBody, route } from "@/lib/http.ts";
import { guideLimiter } from "@/lib/limits.ts";
import { guideSchema } from "@/lib/validation.ts";

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
const headers = (crisis: boolean) => ({ "content-type": "text/plain; charset=utf-8", "x-crisis": crisis ? "1" : "0", "cache-control": "no-store" });

// The site guide. Open to everyone (no sign-in), so it is rate limited per address.
// Crisis language always gets the emergency message first, with or without the AI.
export const POST = route(async (req: Request) => {
  const limit = guideLimiter(clientIp(req));
  if (!limit.ok) throw new HttpError(429, "That's a lot of questions in a short time. Please try again in a few minutes.");
  const { messages } = await parseBody(req, guideSchema);
  const last = messages.at(-1)!;
  if (last.role !== "user") throw new HttpError(400, "The last message must be yours.");
  const crisis = detectCrisis(last.content);
  // The guide still answers if the directory can't be loaded; it just can't suggest anyone.
  const dir = await guideDirectory().catch((err) => { console.error("guide directory error", err); return []; });

  if (!client) {
    const text = crisis ? `${CRISIS_MESSAGE}\n\nThe Get help now page lists more places to call.` : guideReply(last.content, dir);
    return new Response(text, { headers: headers(crisis) });
  }

  const me = await getSessionUser();
  const viewer = !me ? "a visitor who is not signed in" : `a signed-in ${me.role.toLowerCase()} named ${me.name}`;
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (crisis) controller.enqueue(encoder.encode(CRISIS_MESSAGE + "\n\n"));
      try {
        const stream = client.beta.messages.stream({
          model: GUIDE_MODEL,
          max_tokens: 900,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "low" },
          system: guideSystem(viewer, dir),
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") controller.enqueue(encoder.encode(event.delta.text));
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode(guideReply(last.content, dir)));
      } catch (err) {
        console.error("guide error", err);
        controller.enqueue(encoder.encode(guideReply(last.content, dir)));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: headers(crisis) });
});
