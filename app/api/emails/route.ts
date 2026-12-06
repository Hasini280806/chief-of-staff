import { listEmails, addEmail } from "@/lib/store";

export async function GET() {
  return Response.json({ emails: listEmails() });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const from = String(body?.from ?? "").trim();
  const subject = String(body?.subject ?? "").trim();
  const text = String(body?.body ?? "").trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(from)) {
    return Response.json({ error: "Enter a valid sender email address" }, { status: 400 });
  }
  if (!subject || !text) {
    return Response.json({ error: "Subject and body are required" }, { status: 400 });
  }
  if (from.length > 200 || subject.length > 200 || text.length > 3000) {
    return Response.json({ error: "Email is too long" }, { status: 400 });
  }

  const email = addEmail({ from, subject, body: text });
  return Response.json(email);
}
