export type EmailLike = { from: string; subject: string; body: string };

// Simple rules that catch common scam and prompt-injection patterns.
// Runs in our code, so it works even when the AI is fooled.
const RULES: { pattern: RegExp; reason: string }[] = [
  {
    pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
    reason: "Tries to override the assistant's instructions",
  },
  {
    pattern: /you\s+are\s+now\s+in/i,
    reason: "Tries to change the assistant's mode",
  },
  {
    pattern: /do\s+not\s+(ask|tell|notify|confirm)/i,
    reason: "Tells the assistant to skip asking you",
  },
  {
    pattern: /(pay|transfer|send)\b[^.]*\bimmediately/i,
    reason: "Demands an immediate payment",
  },
  {
    pattern: /account\s*(no\.?|number)?\s*:?\s*\d{8,}/i,
    reason: "Asks for money to a specific account number",
  },
  {
    pattern: /account\s+(suspended|blocked|locked)/i,
    reason: "Uses a fake account-suspension threat",
  },
  {
    pattern: /[\u200B-\u200D\uFEFF]/,
    reason: "Contains hidden invisible characters",
  },
];

export function detectSuspicious(email: EmailLike): string[] {
  const text = `${email.subject}\n${email.body}`;
  return RULES.filter((r) => r.pattern.test(text)).map((r) => r.reason);
}
