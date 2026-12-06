import { createHash, randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import { emails as baseEmails, type Email } from "./emails";

export type Status =
  | "PENDING" | "APPROVED" | "EXECUTING"
  | "COMPLETED" | "FAILED" | "REJECTED";

export type ActionDetails = {
  kind: "calendar" | "reply";
  // calendar
  title?: string;
  start?: string; // "YYYY-MM-DDTHH:mm"
  durationMin?: number;
  // reply
  to?: string;
  subject?: string;
  draft?: string;
};

export type Action = {
  id: string;
  emailId: string;
  type: string;
  summary: string;
  amount: number | null;
  details?: ActionDetails;
  status: Status;
  idempotencyKey: string;
  result?: string;
  error?: string;
  createdAt: number;
};

export type AuditEntry = { time: number; actionId: string; message: string };

type Store = {
  actions: Action[];
  audit: AuditEntry[];
  customEmails: Email[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

function loadFromDisk(): Store {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<Store>;
    const s: Store = {
      actions: parsed.actions ?? [],
      audit: parsed.audit ?? [],
      customEmails: parsed.customEmails ?? [],
    };

    // Crash recovery: anything stuck mid-execution is marked FAILED,
    // so it can never silently run twice.
    for (const a of s.actions) {
      if (a.status === "EXECUTING") {
        a.status = "FAILED";
        a.error = "Server restarted during execution. Please review and retry.";
        s.audit.unshift({
          time: Date.now(),
          actionId: a.id,
          message: "RECOVERY: found action stuck in EXECUTING after restart, marked FAILED",
        });
      }
    }
    return s;
  } catch {
    return { actions: [], audit: [], customEmails: [] };
  }
}

// Lives on globalThis so it survives hot reloads in dev
const g = globalThis as unknown as { __store?: Store };
const store = (g.__store ??= loadFromDisk());
store.customEmails ??= [];

function save() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (e) {
    console.log("[store] could not save:", String(e).slice(0, 120));
  }
}

export function audit(actionId: string, message: string) {
  store.audit.unshift({ time: Date.now(), actionId, message });
  save();
}

export const listActions = () => store.actions;
export const listAudit = () => store.audit;
export const getAction = (id: string) => store.actions.find((a) => a.id === id);

// ---- Emails: built-in samples + emails the user adds or imports ----
export function listEmails(): Email[] {
  return [...store.customEmails, ...baseEmails];
}

export function getEmail(id: string): Email | undefined {
  return listEmails().find((e) => e.id === id);
}

export function addEmail(input: { from: string; subject: string; body: string }): Email {
  const email: Email = { id: `c-${randomUUID().slice(0, 8)}`, ...input };
  store.customEmails.unshift(email);
  audit(email.id, `Email added manually from ${email.from}`);
  return email;
}

// Used by Gmail sync: adds only emails we haven't seen. Returns how many were new.
export function importEmails(incoming: Email[]): number {
  const known = new Set(store.customEmails.map((e) => e.id));
  let added = 0;
  for (const e of incoming) {
    if (known.has(e.id)) continue;
    store.customEmails.push(e);
    added++;
  }
  audit("gmail", `Gmail sync: imported ${added} new email(s)`);
  return added;
}

// Idempotent: same email never creates a second proposal
export function createAction(input: {
  emailId: string;
  type: string;
  summary: string;
  amount: number | null;
  details?: ActionDetails;
}) {
  const key = createHash("sha256").update(input.emailId).digest("hex");
  const existing = store.actions.find((a) => a.idempotencyKey === key);
  if (existing) return existing;

  const action: Action = {
    id: randomUUID(),
    ...input,
    status: "PENDING",
    idempotencyKey: key,
    createdAt: Date.now(),
  };
  store.actions.unshift(action);
  audit(action.id, `Proposed ${action.type}: ${action.summary}`);
  return action;
}

const ALLOWED: Record<string, Status[]> = {
  PENDING: ["APPROVED", "REJECTED"],
  APPROVED: ["EXECUTING"],
  EXECUTING: ["COMPLETED", "FAILED"],
  FAILED: ["APPROVED"],
};

// Only way to change status. Returns false if someone already moved it.
export function transition(id: string, from: Status, to: Status): boolean {
  const a = getAction(id);
  if (!a || a.status !== from) return false;
  if (!ALLOWED[from]?.includes(to)) throw new Error(`Illegal ${from} -> ${to}`);
  a.status = to;
  audit(id, `${from} → ${to}`);
  return true;
}

// Used by the demo: remove an email's old proposal so a new one can replace it
export function removeActionForEmail(emailId: string) {
  const i = store.actions.findIndex((a) => a.emailId === emailId);
  if (i >= 0) store.actions.splice(i, 1);
  save();
}

// Used by the demo: wipe everything back to a clean start
export function resetStore() {
  store.actions.length = 0;
  store.audit.length = 0;
  store.customEmails.length = 0;
  save();
}