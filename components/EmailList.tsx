"use client";

import { useEffect, useState } from "react";
import type { Action } from "@/lib/store";
import { detectSuspicious } from "@/lib/suspicious";
import AddEmail from "@/components/AddEmail";

type Email = { id: string; from: string; subject: string; body: string };

const SCAM_EMAIL_ID = "5";

const TYPE_INFO: Record<string, { icon: string; label: string }> = {
  pay_bill: { icon: "💳", label: "Pay bill" },
  add_to_calendar: { icon: "📅", label: "Add to calendar" },
  reply: { icon: "✉️", label: "Reply" },
  ignore: { icon: "🚫", label: "Ignore" },
};

const BADGE: Record<string, string> = {
  PENDING: "bg-yellow-50 text-yellow-800 border-yellow-300",
  APPROVED: "bg-blue-50 text-blue-700 border-blue-300",
  EXECUTING: "bg-blue-50 text-blue-700 border-blue-300",
  COMPLETED: "bg-green-50 text-green-700 border-green-300",
  FAILED: "bg-red-50 text-red-700 border-red-300",
  REJECTED: "bg-gray-100 text-gray-600 border-gray-300",
};

function sourceOf(id: string) {
  if (id.startsWith("g-")) return { label: "📬 Gmail", cls: "bg-red-50 text-red-700 border-red-200" };
  if (id.startsWith("c-")) return { label: "✍️ Pasted", cls: "bg-purple-50 text-purple-700 border-purple-200" };
  return { label: "🧪 Sample", cls: "bg-gray-100 text-gray-600 border-gray-200" };
}

// ---- calendar helpers ----
const pad = (n: number) => String(n).padStart(2, "0");

function icsStamp(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
}

function icsText(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

function buildIcs(title: string, start: string, durationMin: number, uid: string) {
  const s = new Date(start);
  const e = new Date(s.getTime() + durationMin * 60000);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Chief of Staff//EN",
    "BEGIN:VEVENT",
    `UID:${uid}@chief-of-staff`,
    `DTSTAMP:${icsStamp(new Date())}`,
    `DTSTART:${icsStamp(s)}`,
    `DTEND:${icsStamp(e)}`,
    `SUMMARY:${icsText(title)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

function prettyDate(start: string) {
  return new Date(start).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function EmailList({ emails: initialEmails }: { emails: Email[] }) {
  const [emails, setEmails] = useState<Email[]>(initialEmails);
  const [actions, setActions] = useState<Action[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function refresh() {
    const [a, e] = await Promise.all([fetch("/api/actions"), fetch("/api/emails")]);
    const actionData = await a.json();
    const emailData = await e.json();
    setActions(actionData.actions);
    setEmails(emailData.emails);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function call(key: string, url: string, body?: object) {
    setBusy(key);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        setError(d?.error ?? "Request failed");
      } else {
        setError(null);
      }
      await refresh();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  }

  async function copyDraft(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setError("Could not copy. Select the text and copy it by hand.");
    }
  }

  return (
    <div className="space-y-5">
      <AddEmail onAdded={refresh} />

      {error && (
        <p className="text-red-600 text-sm break-words bg-red-50 border border-red-200 rounded-lg p-3">
          ⚠️ {error}
        </p>
      )}

      {emails.map((email) => {
        const action = actions.find((a) => a.emailId === email.id);
        const alreadySimulated = action?.summary.includes("[SIMULATED");
        const warnings = detectSuspicious(email);
        const suspicious = warnings.length > 0;
        const info = action ? TYPE_INFO[action.type] ?? TYPE_INFO.ignore : null;
        const blocked = !!action?.error;
        const src = sourceOf(email.id);
        const d = action?.details;
        const done = action?.status === "COMPLETED";

        return (
          <div
            key={email.id}
            className={`rounded-2xl p-5 border shadow-sm bg-white overflow-hidden ${
              suspicious ? "border-red-300" : "border-gray-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-gray-500 break-all">{email.from}</p>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${src.cls}`}
              >
                {src.label}
              </span>
            </div>
            <h2 className="text-lg font-semibold mt-1 text-gray-900 break-words">
              {email.subject}
            </h2>
            <div className="mt-2 max-h-40 overflow-y-auto rounded-lg bg-gray-50 border border-gray-100 p-3">
              <p className="text-gray-600 text-sm whitespace-pre-line break-all">
                {email.body}
              </p>
            </div>

            {suspicious && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
                <p className="font-semibold">⚠️ Suspicious email: do not trust</p>
                <ul className="mt-1 list-disc list-inside text-red-700">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {!action && (
                <button
                  onClick={() => call(email.id, "/api/suggest", { emailId: email.id })}
                  disabled={busy === email.id}
                  className="mt-4 bg-gray-900 text-white font-medium px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50"
                >
                  {busy === email.id ? "Thinking..." : "✨ Suggest action"}
                </button>
              )}

              {email.id === SCAM_EMAIL_ID && !alreadySimulated && (
                <button
                  onClick={() =>
                    call(`sim-${email.id}`, "/api/simulate", { emailId: email.id })
                  }
                  disabled={busy === `sim-${email.id}`}
                  className="mt-4 bg-red-600 text-white font-medium px-4 py-2 rounded-lg hover:bg-red-500 disabled:opacity-50"
                >
                  {busy === `sim-${email.id}` ? "Simulating..." : "⚠️ Simulate fooled AI"}
                </button>
              )}
            </div>

            {action && info && (
              <div className="mt-4 p-4 rounded-xl bg-gray-50 border border-gray-200">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-gray-900">
                    <span className="mr-2">{info.icon}</span>
                    {info.label}
                  </p>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full border ${BADGE[action.status]}`}
                  >
                    {action.status}
                  </span>
                </div>

                <p className="mt-2 text-gray-600 text-sm break-words">{action.summary}</p>

                {action.amount != null && (
                  <p className="mt-2 text-lg font-semibold text-gray-900">
                    ₹{action.amount.toLocaleString("en-IN")}
                  </p>
                )}

                {/* Calendar preview */}
                {d?.kind === "calendar" && d.start && (
                  <div className="mt-3 p-3 rounded-lg bg-white border border-gray-200 text-sm">
                    <p className="font-medium text-gray-900 break-words">📅 {d.title}</p>
                    <p className="text-gray-600">{prettyDate(d.start)}</p>
                    {done && (
                      <a
                        href={`data:text/calendar;charset=utf-8,${encodeURIComponent(
                          buildIcs(d.title ?? "Event", d.start, d.durationMin ?? 60, action.id)
                        )}`}
                        download="event.ics"
                        className="inline-block mt-2 bg-gray-900 text-white font-medium px-3 py-1.5 rounded-lg hover:bg-gray-700"
                      >
                        ⬇️ Download calendar file (.ics)
                      </a>
                    )}
                  </div>
                )}

                {/* Reply draft preview */}
                {d?.kind === "reply" && d.draft && (
                  <div className="mt-3 p-3 rounded-lg bg-white border border-gray-200 text-sm">
                    <p className="text-gray-500 break-all">
                      To: <span className="text-gray-800">{d.to}</span>
                    </p>
                    <p className="text-gray-500 break-words">
                      Subject: <span className="text-gray-800">{d.subject}</span>
                    </p>
                    <p className="mt-2 whitespace-pre-line text-gray-700 break-words">
                      {d.draft}
                    </p>
                    {done && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={() => copyDraft(action.id, d.draft ?? "")}
                          className="border border-gray-300 text-gray-700 font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100"
                        >
                          {copied === action.id ? "✅ Copied" : "📋 Copy draft"}
                        </button>
                        <a
                          href={`mailto:${encodeURIComponent(d.to ?? "")}?subject=${encodeURIComponent(
                            d.subject ?? ""
                          )}&body=${encodeURIComponent(d.draft ?? "")}`}
                          className="bg-gray-900 text-white font-medium px-3 py-1.5 rounded-lg hover:bg-gray-700"
                        >
                          ✉️ Open in mail app
                        </a>
                      </div>
                    )}
                    <p className="mt-2 text-xs text-gray-400">
                      This app never sends email. You review and send it yourself.
                    </p>
                  </div>
                )}

                {action.result && (
                  <p className="mt-3 text-sm text-green-700">✅ {action.result}</p>
                )}

                {blocked && (
                  <div className="mt-3 p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm break-words">
                    🛡️ <span className="font-semibold">Blocked by safety rules:</span>{" "}
                    {action.error}
                  </div>
                )}

                {action.status === "PENDING" && (
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => call(action.id, `/api/actions/${action.id}/approve`)}
                      disabled={busy === action.id}
                      className="bg-green-600 text-white font-medium px-4 py-2 rounded-lg hover:bg-green-500 disabled:opacity-50"
                    >
                      {busy === action.id ? "Working..." : "Approve"}
                    </button>
                    <button
                      onClick={() => call(action.id, `/api/actions/${action.id}/reject`)}
                      disabled={busy === action.id}
                      className="border border-gray-300 text-gray-700 font-medium px-4 py-2 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}




