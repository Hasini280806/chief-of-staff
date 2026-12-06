"use client";

import { useEffect, useState } from "react";

const MESSAGES: Record<string, { text: string; good: boolean }> = {
  connected: { text: "Gmail connected (read-only).", good: true },
  denied: { text: "You cancelled the Google login.", good: false },
  badstate: { text: "Login check failed. Please try connecting again.", good: false },
  error: { text: "Could not finish connecting Gmail. Try again.", good: false },
};

export default function GmailPanel() {
  const [connected, setConnected] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; good: boolean } | null>(null);

  async function loadStatus() {
    try {
      const res = await fetch("/api/gmail/status");
      const data = await res.json();
      setConnected(data.connected);
    } catch {
      setConnected(false);
    }
  }

  useEffect(() => {
    loadStatus();
    const q = new URLSearchParams(window.location.search).get("gmail");
    if (q && MESSAGES[q]) {
      setNote(MESSAGES[q]);
      window.history.replaceState({}, "", "/"); // clean the address bar
    }
  }, []);

  async function sync() {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/gmail/sync", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setNote({ text: data.error ?? "Sync failed", good: false });
        return;
      }
      setNote({
        text: `Fetched ${data.fetched} emails, ${data.added} new.`,
        good: true,
      });
      setTimeout(() => window.location.reload(), 800);
    } catch (e) {
      setNote({ text: String(e), good: false });
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    await fetch("/api/gmail/status", { method: "DELETE" });
    setConnected(false);
    setNote({ text: "Gmail disconnected.", good: true });
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 mb-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="font-semibold text-gray-900">📬 Gmail</p>
          <p className="text-sm text-gray-500">
            {connected === null
              ? "Checking..."
              : connected
              ? "Connected with read-only access. The app can never send, delete or change email."
              : "Connect a test account to read real emails. Read-only."}
          </p>
        </div>

        <div className="flex gap-2">
          {connected ? (
            <>
              <button
                onClick={sync}
                disabled={busy}
                className="bg-gray-900 text-white font-medium px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50"
              >
                {busy ? "Syncing..." : "🔄 Sync inbox"}
              </button>
              <button
                onClick={disconnect}
                className="border border-gray-300 text-gray-700 font-medium px-4 py-2 rounded-lg hover:bg-gray-100"
              >
                Disconnect
              </button>
            </>
          ) : (
            <a
              href="/api/gmail/login"
              className="bg-gray-900 text-white font-medium px-4 py-2 rounded-lg hover:bg-gray-700"
            >
              Connect Gmail
            </a>
          )}
        </div>
      </div>

      {note && (
        <p
          className={`mt-3 text-sm rounded-lg p-3 border ${
            note.good
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {note.text}
        </p>
      )}
    </div>
  );
}

