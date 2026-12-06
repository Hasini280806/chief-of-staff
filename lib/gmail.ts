import { google } from "googleapis";
import fs from "fs";
import path from "path";

// READ-ONLY: this app can never send, delete or modify email.
const SCOPES = ["https://www.googleapis.com/auth/gmail.readonly"];

// Skip Google's own system mail (welcome, security, setup tips).
const INBOX_QUERY = "in:inbox -from:google.com -from:accounts.google.com";

const DATA_DIR = path.join(process.cwd(), ".data");
const TOKEN_FILE = path.join(DATA_DIR, "gmail-token.json");

export function oauthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

export function authUrl(state: string) {
  return oauthClient().generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
    state,
  });
}

function saveTokens(tokens: object) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_FILE, JSON.stringify(tokens), "utf8");
}

function loadTokens(): Record<string, unknown> | null {
  try {
    return JSON.parse(fs.readFileSync(TOKEN_FILE, "utf8"));
  } catch {
    return null;
  }
}

export function isConnected(): boolean {
  return loadTokens() !== null;
}

export function disconnect() {
  try {
    fs.unlinkSync(TOKEN_FILE);
  } catch {
    // already disconnected
  }
}

export async function connectWithCode(code: string) {
  const client = oauthClient();
  const { tokens } = await client.getToken(code);
  saveTokens(tokens);
}

// "Name <addr@site.com>" -> "addr@site.com"
function plainAddress(from: string): string {
  const m = from.match(/<([^>]+)>/);
  return (m ? m[1] : from).trim().toLowerCase();
}

function decode(data: string): string {
  return Buffer.from(data, "base64url").toString("utf8");
}

// Real emails are full of long tracking links. Replace them with "[link]" so the
// text is readable, the AI sees only the useful part, and links can't smuggle in
// instructions.
function cleanBody(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/<?https?:\/\/[^\s>]+>?/gi, "[link]")
    .replace(/(\[link\]\s*){2,}/g, "[link] ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 1500);
}

type Part = {
  mimeType?: string | null;
  body?: { data?: string | null } | null;
  parts?: Part[] | null;
};

function findText(part: Part | undefined): string {
  if (!part) return "";
  if (part.mimeType === "text/plain" && part.body?.data) return decode(part.body.data);
  for (const p of part.parts ?? []) {
    const t = findText(p);
    if (t) return t;
  }
  return "";
}

export type GmailEmail = { id: string; from: string; subject: string; body: string };

export async function fetchRecentEmails(max = 10): Promise<GmailEmail[]> {
  const tokens = loadTokens();
  if (!tokens) throw new Error("Gmail is not connected");

  const client = oauthClient();
  client.setCredentials(tokens);
  client.on("tokens", (t) => saveTokens({ ...tokens, ...t })); // keep refreshed tokens

  const gmail = google.gmail({ version: "v1", auth: client });
  const list = await gmail.users.messages.list({
    userId: "me",
    maxResults: max,
    q: INBOX_QUERY,
  });

  const out: GmailEmail[] = [];
  for (const m of list.data.messages ?? []) {
    if (!m.id) continue;
    const msg = await gmail.users.messages.get({ userId: "me", id: m.id, format: "full" });
    const headers = msg.data.payload?.headers ?? [];
    const h = (name: string) =>
      headers.find((x) => x.name?.toLowerCase() === name)?.value ?? "";

    const raw = findText(msg.data.payload as Part) || msg.data.snippet || "";

    out.push({
      id: `g-${m.id}`,
      from: plainAddress(h("from")),
      subject: h("subject").slice(0, 200) || "(no subject)",
      body: cleanBody(raw),
    });
  }
  return out;
}


