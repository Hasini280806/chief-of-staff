import { listActions, listAudit } from "@/lib/store";

export async function GET() {
  return Response.json({ actions: listActions(), audit: listAudit() });
}
