import AuditLog from "@/components/AuditLog";
import Link from "next/link";

export default function AuditPage() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-8">
      <header className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              📜 Audit Log
            </h1>
            <p className="text-gray-500 mt-1">
              Every action the agent proposes, approves, rejects or blocks is
              recorded here.
            </p>
          </div>
          <Link
            href="/"
            className="text-sm font-medium bg-white text-gray-700 border border-gray-300 rounded-lg px-4 py-2 hover:bg-gray-100"
          >
            ← Back to inbox
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
          <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
            🛡️ Blocked by safety rules
          </span>
          <span className="px-3 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
            ✅ Completed
          </span>
          <span className="px-3 py-1 rounded-full bg-yellow-50 text-yellow-800 border border-yellow-200">
            🎭 Demo event
          </span>
        </div>
      </header>

      <AuditLog />
    </main>
  );
}
