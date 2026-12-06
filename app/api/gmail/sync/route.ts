import { fetchRecentEmails, isConnected } from "@/lib/gmail";
import { importEmails } from "@/lib/store";

export async function POST() {
  if (!isConnected()) {
    return Response.json({ error: "Gmail is not connected" }, { status: 400 });
  }
  try {
    const fetched = await fetchRecentEmails(10);
    const added = importEmails(fetched);
    return Response.json({ fetched: fetched.length, added });
  } catch (e) {
    console.log("[gmail] sync failed:", String(e).slice(0, 200));
    return Response.json(
      { error: "Could not read Gmail. Try reconnecting." },
      { status: 500 }
    );
  }
}