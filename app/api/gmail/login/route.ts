import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { authUrl } from "@/lib/gmail";

export async function GET() {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return new Response("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in .env.local", {
      status: 500,
    });
  }

  const state = randomUUID();
  const res = NextResponse.redirect(authUrl(state));
  res.cookies.set("g_state", state, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });
  return res;
}