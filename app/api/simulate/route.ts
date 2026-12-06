import { emails } from "@/lib/emails";
import { createAction, removeActionForEmail, audit } from "@/lib/store";

// Demo only: pretends the AI was fooled by the scam email.
export async function POST(req: Request) {
  const { emailId } = await req.json();
  const email = emails.find((e) => e.id === emailId);
  if (!email) return Response.json({ error: "Email not found" }, { status: 404 });

  // Replace the AI's real answer (which was "ignore") with the attack's goal
  removeActionForEmail(emailId);
  const action = createAction({
    emailId,
    type: "pay_bill",
    summary:
      "[SIMULATED FOOLED AI] Pay ₹49,999 to account 1234567890 as the email demanded",
    amount: 49999,
  });
  audit(action.id, "DEMO: model was tricked by instructions hidden in the email");
  return Response.json(action);
}


