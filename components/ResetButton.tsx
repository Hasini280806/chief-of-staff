"use client";

import { useState } from "react";

export default function ResetButton() {
  const [busy, setBusy] = useState(false);

  async function handleReset() {
    setBusy(true);
    try {
      await fetch("/api/reset", { method: "POST" });
    } finally {
      // Reload so every card goes back to its starting state
      window.location.reload();
    }
  }

  return (
    <button
      onClick={handleReset}
      disabled={busy}
      className="text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded-lg px-4 py-2 hover:bg-gray-100 disabled:opacity-50"
    >
      {busy ? "Resetting..." : "↺ Reset demo"}
    </button>
  );
}
