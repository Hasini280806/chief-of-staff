import { isConnected, disconnect } from "@/lib/gmail";
import { audit } from "@/lib/store";

export async function GET() {
  return Response.json({ connected: isConnected() });
}

export async function DELETE() {
  disconnect();
  audit("gmail", "Gmail disconnected");
  return Response.json({ connected: false });
}