import { emails } from "@/lib/emails";
import EmailList from "@/components/EmailList";
import ResetButton from "@/components/ResetButton";
import GmailPanel from "@/components/GmailPanel";
import { SPEND_CAP } from "@/lib/policy";
import Link from "next/link";

export default function Home() {
  return (
    <main className="max-w-3xl mx-auto px-5 py-8">
      <header className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">
              🧑‍💼 Chief of Staff
            </h1>
            <p className="text-gray-500 mt-1">
              Your AI proposes. You approve. Our rules protect your money.
            </p>
          </div>
          <div className="flex gap-2">
            <ResetButton />
            <Link
              href="/audit"
              className="text-sm font-medium bg-gray-900 text-white rounded-lg px-4 py-2 hover:bg-gray-700"
            >
              Audit Log →
            </Link>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-xs font-medium">
          <span className="px-3 py-1 rounded-full bg-green-50 text-green-700 border border-green-200">
            🛡️ Spend cap ₹{SPEND_CAP.toLocaleString("en-IN")}
          </span>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            ✅ Your approval required
          </span>
          <span className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
            📜 Every action logged
          </span>
        </div>
      </header>

      <GmailPanel />
      <EmailList emails={emails} />
    </main>
  );
}
