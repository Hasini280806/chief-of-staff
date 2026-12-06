// Replaces sensitive details with tags BEFORE text is sent to the AI.
// Order matters: longer patterns first so they aren't half-matched.
const RULES: { type: string; pattern: RegExp }[] = [
  {
    type: "OTP",
    pattern: /\b(otp|one[- ]time password|verification code)\b[^0-9\n]{0,20}\d{4,8}/gi,
  },
  {
    type: "CARD",
    pattern: /\b(?:\d{4}[ -]?){3}\d{1,4}\b/g,
  },
  {
    type: "AADHAAR",
    pattern: /\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g,
  },
  {
    type: "PAN",
    pattern: /\b[A-Z]{5}\d{4}[A-Z]\b/g,
  },
  {
    type: "PHONE",
    pattern: /(?:\+91[ -]?)?\b[6-9]\d{9}\b/g,
  },
];

export type RedactionResult = {
  text: string;
  found: string[]; // e.g. ["AADHAAR", "PAN"]
};

export function redact(input: string): RedactionResult {
  let text = input;
  const found: string[] = [];

  for (const rule of RULES) {
    text = text.replace(rule.pattern, () => {
      if (!found.includes(rule.type)) found.push(rule.type);
      return `[${rule.type}]`;
    });
  }

  return { text, found };
}
