import { transition } from "@/lib/store";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  transition(id, "PENDING", "REJECTED");
  return Response.json({ ok: true });
}
