"use client";
import { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { authFetch } from "../lib/authFetch";
import { useAuthGuard } from "../lib/useAuthGuard";
import { API_URL } from "../lib/config";

export default function HistoryPage() {
  const checking = useAuthGuard();
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    if (checking) return;
    authFetch(`${API_URL}/history`)
      .then((res) => res.json())
      .then((data) => setHistory(Array.isArray(data) ? data : []));
  }, [checking]);

  if (checking) {
    return <p className="p-8 text-gray-500">Loading...</p>;
  }

  return (
    <div className="flex min-h-screen bg-[#F7F8F3]">
      <Sidebar />
      <main className="flex-1 py-10 px-6 md:px-10 md:ml-64">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-[#1F3D2B] mb-6">
          Application History
        </h1>

        {history.length === 0 && (
          <p className="text-gray-500">No applications yet.</p>
        )}

        <div className="flex flex-col gap-4">
          {history.map((entry) => (
            <div key={entry.id} className="bg-white rounded-2xl shadow-md p-6">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-lg font-semibold text-[#1F3D2B]">
                    {entry.job_title}
                  </h2>
                  <p className="text-gray-600">{entry.company}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {entry.send_method} — {new Date(entry.sent_at).toLocaleDateString()}
                  </p>
                </div>
                <a
                  href={`/resumes/${entry.resume_id}`}
                  className="text-[#1F3D2B] font-semibold underline text-sm"
                >
                  View Resume
                </a>
              </div>

              {entry.is_outdated && (
                <div className="bg-yellow-50 border border-yellow-300 text-yellow-800 rounded-lg p-2 mt-3 text-sm">
                  This job's requirements have changed since this resume was generated. Consider regenerating.
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      </main>
    </div>
  );
}
