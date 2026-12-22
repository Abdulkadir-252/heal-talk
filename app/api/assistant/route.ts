import Anthropic from "@anthropic-ai/sdk";
import { ASSISTANT_MODEL, ASSISTANT_SYSTEM } from "@/lib/assistant.ts";
import { requireUser } from "@/lib/auth.ts";
import { CRISIS_MESSAGE, detectCrisis } from "@/lib/crisis.ts";
import { HttpError, parseBody, route } from "@/lib/http.ts";
import { assistantLimiter } from "@/lib/limits.ts";
import { assistantSchema } from "@/lib/validation.ts";

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

// Streams the reply as plain text. Crisis language gets the emergency message first, every time,
// whether or not the AI is configured: safety never depends on the model.
export const POST = route(async (req: Request) => {
  const me = await requireUser("PATIENT");
  const { messages } = await parseBody(req, assistantSchema);
  if (messages.at(-1)?.role !== "user") throw new HttpError(400, "The last message must be yours.");
  const crisis = detectCrisis(messages.at(-1)!.content);
  const encoder = new TextEncoder();

  if (!client) {
    const text = crisis
      ? CRISIS_MESSAGE
      : "The AI assistant isn't switched on for this server yet. In the meantime, try the breathing exercise on your dashboard, or book a session with one of our psychologists.";
    return new Response(text, { headers: { "content-type": "text/plain; charset=utf-8", "x-crisis": crisis ? "1" : "0" } });
  }
  const limit = assistantLimiter(me.id);
  if (!limit.ok) throw new HttpError(429, "You've reached the assistant's hourly limit. Try again a little later.");

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (crisis) controller.enqueue(encoder.encode(CRISIS_MESSAGE + "\n\n"));
      try {
        const stream = client.beta.messages.stream({
          model: ASSISTANT_MODEL,
          max_tokens: 1024,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default", // if a safety classifier declines, retry on the right model automatically
          output_config: { effort: "low" },
          system: ASSISTANT_SYSTEM,
          messages,
        });
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode("\n\nI can't help with that here. If you're struggling, please book a session or call 112 in an emergency."));
        }
      } catch (err) {
        console.error("assistant error", err);
        controller.enqueue(encoder.encode("\n\nThe assistant is unavailable right now. Please try again in a minute."));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "x-crisis": crisis ? "1" : "0", "cache-control": "no-store" } });
});
