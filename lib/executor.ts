import type { Action } from "./store";

// Payments are SIMULATED. Calendar and reply produce a ready-to-use draft that
// the user takes with them. The app itself never sends email.
export async function execute(a: Action): Promise<string> {
  await new Promise((r) => setTimeout(r, 800));
  switch (a.type) {
    case "pay_bill":
      return `Payment of ₹${a.amount ?? "?"} sent (simulated)`;
    case "add_to_calendar":
      return a.details?.start
        ? "Event ready. Download the calendar file below."
        : "No valid event details were found, so nothing was created.";
    case "reply":
      return a.details?.draft
        ? "Draft ready. Review it, then send it from your own mail app."
        : "No draft was produced, so nothing was created.";
    default:
      return "No action needed";
  }
}