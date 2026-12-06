"use client";

import { useEffect, useState } from "react";

type Entry = { time: number; actionId: string; message: string };

function styleFor(message: string) {
  if (message.startsWith("BLOCKED")) {
    return {
      box: "border-red-300 bg-red-50",
      text: "text-red-800",
      icon: "🛡️",
    };
  }
  if (message.startsWith("DEMO")) {
    return {
      box: "border-yellow-300 bg-yellow-50",
      text: "text-yellow-800",
      icon: "🎭",
    };
  }
  if (message.includes("COMPLETED")) {
    return {
      box: "border-green-300 bg-green-50",
      text: "text-green-800",
      icon: "✅",
    };
  }
  if (message.startsWith("Proposed")) {
    return {
      box: "border-gray-200 bg-white",
      text: "text-gray-800",
      icon: "💡",
    };
  }
  return {
    box: "border-gray-200 bg-white",
    text: "text-gray-700",
    icon: "➡️",
  };
}

export default function AuditLog() {
  const [entries, setEntries] = useState<Entry[]>([]);

  async function load() {
    try {
      const res = await fetch("/api/actions");
      const data = await res.json();
      setEntries(data.audit ?? []);
    } catch {
      // ignore, will retry
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 3000); // refresh every 3 seconds
    return () => clearInterval(t);
  }, []);

  if (entries.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-6 text-gray-500 text-center">
        No activity yet. Go back to the inbox and click &quot;Suggest action&quot;
        on an email.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {entries.map((e, i) => {
        const s = styleFor(e.message);
        return (
          <div
            key={i}
            className={`border rounded-xl p-4 shadow-sm ${s.box}`}
          >
            <div className="flex justify-between text-xs text-gray-500">
              <span>{new Date(e.time).toLocaleTimeString()}</span>
              <span className="font-mono">#{e.actionId.slice(0, 6)}</span>
            </div>
            <p className={`mt-1 text-sm font-medium ${s.text}`}>
              <span className="mr-2">{s.icon}</span>
              {e.message.startsWith("BLOCKED") ? e.message : e.message}
            </p>
          </div>
        );
      })}
    </div>
  );
}

