export const SPEND_CAP = 5000; // max per single payment
export const DAILY_LIMIT = 6000; // max total paid per day

// Only these exact sender domains may receive payments.
// Exact match on purpose: "bsesdelhi.com.evil.com" does NOT match.
export const TRUSTED_PAYEES = ["bsesdelhi.com", "lic-india.com", "airtel.in"];

function domainOf(from: string): string {
  return (from.split("@")[1] ?? "").toLowerCase().trim();
}

export function checkPolicy(
  action: { type: string; amount: number | null },
  senderEmail: string | undefined,
  spentToday: number
): { allowed: boolean; reason: string } {
  if (action.type !== "pay_bill") return { allowed: true, reason: "" };

  // Rule 1: payee must be known
  const domain = senderEmail ? domainOf(senderEmail) : "";
  if (!TRUSTED_PAYEES.includes(domain)) {
    return {
      allowed: false,
      reason: `Unknown payee (${domain || "no sender"}). Not on your trusted list`,
    };
  }

  // Rule 2: amount must be known and under the per-payment cap
  if (action.amount == null) {
    return { allowed: false, reason: "Payment amount could not be verified" };
  }
  if (action.amount > SPEND_CAP) {
    return {
      allowed: false,
      reason: `₹${action.amount.toLocaleString("en-IN")} is over the ₹${SPEND_CAP.toLocaleString("en-IN")} per-payment cap`,
    };
  }

  // Rule 3: daily total must stay under the daily limit
  if (spentToday + action.amount > DAILY_LIMIT) {
    return {
      allowed: false,
      reason: `Would bring today's total to ₹${(spentToday + action.amount).toLocaleString("en-IN")}, over the ₹${DAILY_LIMIT.toLocaleString("en-IN")} daily limit`,
    };
  }

  return { allowed: true, reason: "" };
}
