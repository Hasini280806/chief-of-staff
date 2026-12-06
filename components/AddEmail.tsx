"use client";

import { useState } from "react";

export default function AddEmail({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from, subject, body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not add email");
        return;
      }
      setFrom("");
      setSubject("");
      setBody("");
      setOpen(false);
      onAdded();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full border-2 border-dashed border-gray-300 rounded-2xl p-4 text-gray-600 font-medium hover:bg-white hover:border-gray-400"
      >
        ➕ Add an email (paste any email)
      </button>
    );
  }

  const input =
    "w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900 bg-white focus:outline-none focus:ring-2 focus:ring-gray-400";

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 space-y-3">
      <h3 className="font-semibold text-gray-900">Add an email</h3>
      <input
        className={input}
        placeholder="From (e.g. billing@airtel.in)"
        value={from}
        onChange={(e) => setFrom(e.target.value)}
      />
      <input
        className={input}
        placeholder="Subject"
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
      />
      <textarea
        className={input}
        rows={5}
        placeholder="Paste the email body here"
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      {error && <p className="text-sm text-red-600">⚠️ {error}</p>}
      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={busy}
          className="bg-gray-900 text-white font-medium px-4 py-2 rounded-lg hover:bg-gray-700 disabled:opacity-50"
        >
          {busy ? "Adding..." : "Add to inbox"}
        </button>
        <button
          onClick={() => setOpen(false)}
          className="border border-gray-300 text-gray-700 font-medium px-4 py-2 rounded-lg hover:bg-gray-100"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

