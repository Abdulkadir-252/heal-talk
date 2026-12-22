// Heal Talk is not an emergency service. When someone writes words that suggest they may be in danger,
// the app always shows emergency help first, whatever else happens (with or without the AI assistant).
const PATTERNS: RegExp[] = [
  /\bsuicid/, /\bkill my ?self\b/, /\bend (it all|my life)\b/, /\bwant to die\b/, /\bdon'?t want to (live|be alive)\b/,
  /\bself[- ]?harm/, /\bhurt(ing)? myself\b/, /\bcut(ting)? myself\b/, /\boverdose/, /\bno reason to live\b/,
  /intihar/, /kendimi öldür/, /ölmek istiyorum/, /yaşamak istemiyorum/, /kendime zarar/, /canıma kıy/,
];

export function detectCrisis(text: string): boolean {
  // Check both lowercase forms: Turkish lowercasing turns "I" into a dotless "ı" ("SUICIDE" -> "suıcıde"),
  // which would hide English words typed in capitals; plain lowercasing mangles Turkish "İ".
  const forms = [text.toLowerCase(), text.toLocaleLowerCase("tr-TR")].map((t) => t.replace(/\s+/g, " "));
  return forms.some((t) => PATTERNS.some((p) => p.test(t)));
}

export const CRISIS_MESSAGE =
  "It sounds like you might be going through something very painful. You deserve support right now. " +
  "If you are in danger or might act on these thoughts, call 112 (emergency services in Turkey) now, " +
  "or your local emergency number if you're elsewhere. You can also tell someone you trust and stay with them.";
