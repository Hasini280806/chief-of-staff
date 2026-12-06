import { getAction, getEmail, listActions, transition, audit } from "@/lib/store";
import { execute } from "@/lib/executor";
import { checkPolicy } from "@/lib/policy";

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const action = getAction(id);
  if (!action) return Response.json({ error: "Not found" }, { status: 404 });
  if (action.status !== "PENDING") {
    return Response.json({ ok: true, note: "already handled" });
  }

  // Safety checks run on the server, so the browser can't bypass them
  const sender = getEmail(action.emailId)?.from;
  const spentToday = listActions()
    .filter(
      (a) =>
        a.type === "pay_bill" &&
        a.status === "COMPLETED" &&
        a.createdAt >= startOfToday()
    )
    .reduce((sum, a) => sum + (a.amount ?? 0), 0);

  const verdict = checkPolicy(action, sender, spentToday);
  if (!verdict.allowed) {
    action.error = verdict.reason;
    audit(id, `BLOCKED by policy: ${verdict.reason}`);
    transition(id, "PENDING", "REJECTED");
    return Response.json(action);
  }

  if (!transition(id, "PENDING", "APPROVED")) {
    return Response.json({ ok: true, note: "already handled" });
  }
  transition(id, "APPROVED", "EXECUTING");

  try {
    action.result = await execute(action);
    transition(id, "EXECUTING", "COMPLETED");
  } catch (e) {
    action.error = String(e);
    transition(id, "EXECUTING", "FAILED");
  }
  return Response.json(action);
}

