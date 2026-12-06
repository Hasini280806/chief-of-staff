import { resetStore } from "@/lib/store";

// Demo helper: wipes all proposals and the audit log
export async function POST() {
  resetStore();
  return Response.json({ ok: true });
}
