/**
 * Short greetings and acknowledgements ("hi", "thanks", "ok") don't need a
 * real AI call — that's a wasted round-trip and a wasted message against
 * the daily Sage quota for something that has an obvious, personalized
 * answer. These are matched client-side before ever hitting the network;
 * only inputs that clearly carry no real question fall into this path.
 */

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

const GREETING_REPLIES = [
  "Hello! I'm Sage, Studora's personal study assistant. What are we studying today?",
  "Hey there! I'm Sage — got a document to go through, or want to talk through your coursework?",
  "Hi! Sage here, ready when you are. What's on your plate today?",
  "Hello! What are we working on today?",
];

const THANKS_REPLIES = [
  "Anytime! Let me know if you want to keep going.",
  "You're welcome — I'm here whenever you need me.",
  "Glad that helped! Ping me if anything else comes up.",
  "Happy to help. What's next?",
];

const ACK_REPLIES = [
  "Got it 👍 What's next?",
  "Sounds good — let me know what else you need.",
  "Noted. I'm here if you want to dig deeper into anything.",
  "👍 Ready when you are.",
];

const BYE_REPLIES = [
  "See you next time — good luck with the studying!",
  "Take care, and come back anytime you need Sage.",
  "Bye for now! I'll be here.",
];

const GREETING_PATTERN = /^(hi+|hello+|hey+|yo|sup|hiya|good\s?(morning|afternoon|evening|night))!*\.?$/i;
const THANKS_PATTERN = /^(thanks|thank\s?you|thx|ty|tysm|much appreciated|appreciate it)!*\.?$/i;
const BYE_PATTERN = /^(bye|goodbye|see\s?ya|see\s?you|later|cya)!*\.?$/i;
const ACK_PATTERN = /^(ok|okay|kk|alright|cool|nice|great|awesome|perfect|got it|sounds good|noted|understood|sure|yep|yup)!*\.?$/i;

/** Returns a canned reply for trivial small-talk, or null if this looks like a real question that should go to Sage. */
export function matchCannedSageReply(rawText: string): string | null {
  const trimmed = rawText.trim();
  // A real question is essentially never this short — cheap guard before
  // running any regex, and it keeps longer messages that happen to start
  // with "hi" (e.g. "hi, can you explain...") from short-circuiting.
  if (!trimmed || trimmed.length > 24) return null;

  if (GREETING_PATTERN.test(trimmed)) return pickRandom(GREETING_REPLIES);
  if (THANKS_PATTERN.test(trimmed)) return pickRandom(THANKS_REPLIES);
  if (BYE_PATTERN.test(trimmed)) return pickRandom(BYE_REPLIES);
  if (ACK_PATTERN.test(trimmed)) return pickRandom(ACK_REPLIES);

  return null;
}
