import { NextRequest, NextResponse } from "next/server";
import { connectWithCode } from "@/lib/gmail";
import { audit } from "@/lib/store";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const home = (q: string) => NextResponse.redirect(new URL(`/?gmail=${q}`, url.origin));

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = req.cookies.get("g_state")?.value;

  if (url.searchParams.get("error")) return home("denied");
  if (!code || !state || !savedState || state !== savedState) return home("badstate");

  try {
    await connectWithCode(code);
    audit("gmail", "Gmail connected with READ-ONLY permission");
    const res = home("connected");
    res.cookies.delete("g_state");
    return res;
  } catch (e) {
    console.log("[gmail] callback failed:", String(e).slice(0, 200));
    return home("error");
  }
}

