"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "../components/Sidebar";
import { authFetch } from "../lib/authFetch";
import { useAuthGuard } from "../lib/useAuthGuard";
import { API_URL } from "../lib/config";

export default function JobsPage() {
  const router = useRouter();
  const checking = useAuthGuard();
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [country, setCountry] = useState("us");
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [generatingId, setGeneratingId] = useState<number | null>(null);
  // React state (setGeneratingId) turant DOM mein button disable nahi karta — us chhote
  // se gap mein agar user jaldi jaldi click kare to multiple requests chali jati hain.
  // ref turant/synchronous hoti hai, isliye ye pehli click ke baad hi baaki clicks ko rok deti hai
  const generatingRef = useRef(false);

  async function runSearch(kw: string, loc: string, ctry: string) {
    setLoading(true);
    const params = new URLSearchParams({ keyword: kw, location: loc, country: ctry });
    const res = await fetch(`${API_URL}/jobs?${params}`, {
      credentials: "include",
    });
    const data = await res.json();
    setJobs(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  // page load hote hi DB mein already-saved jobs turant dikha dete hain (koi external
  // API call nahi, isliye instant) — sirf tab jab auth check confirm ho chuka ho
  async function loadRecent() {
    setLoading(true);
    const res = await fetch(`${API_URL}/jobs/recent`, {
      credentials: "include",
    });
    const data = await res.json();
    setJobs(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => {
    if (checking) return;
    loadRecent();
  }, [checking]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    runSearch(keyword, location, country);
  }

  async function handleGenerateResume(jobId: number) {
    if (generatingRef.current) return;
    generatingRef.current = true;
    setGeneratingId(jobId);

    try {
      const res = await authFetch(
        `${API_URL}/resumes/generate?job_id=${jobId}`,
        { method: "POST" }
      );
      const data = await res.json();

      if (res.ok) {
        router.push(`/resumes/${data.id}`);
      } else {
        alert(data.detail || "Failed to generate resume");
      }
    } catch (err) {
      console.error("Generate resume failed:", err);
      alert(
        err instanceof Error
          ? `Something went wrong while generating the resume: ${err.message}`
          : "Something went wrong while generating the resume"
      );
    } finally {
      generatingRef.current = false;
      setGeneratingId(null);
    }
  }

  if (checking) {
    return <p className="p-8 text-gray-500">Loading...</p>;
  }

  return (
    <div className="flex min-h-screen bg-[#F7F8F3]">
      <Sidebar />
      <main className="flex-1 py-10 px-6 md:px-10 md:ml-64">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-[#1F3D2B] mb-1">
          Search Jobs
        </h1>
        <p className="text-sm text-gray-500 mb-6">
          Find roles that match your profile and generate a tailored resume in one click.
        </p>

        <form onSubmit={handleSearch} className="flex flex-wrap gap-3 mb-8">
          <input
            placeholder="Keyword (e.g. Python Developer)"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 flex-1 min-w-[200px] focus:outline-none focus:border-[#1F3D2B]"
          />
          <input
            placeholder="Location (e.g. New York)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 flex-1 min-w-[200px] focus:outline-none focus:border-[#1F3D2B]"
          />
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-[#1F3D2B]"
          >
            <option value="us">United States</option>
            <option value="gb">United Kingdom</option>
            <option value="pk">Pakistan</option>
            <option value="ca">Canada</option>
            <option value="au">Australia</option>
          </select>
          <button
            type="submit"
            className="bg-[#1F3D2B] text-white font-semibold rounded-full px-8 py-2 hover:opacity-90"
          >
            Search
          </button>
        </form>

        {loading && <p className="text-gray-500">Searching...</p>}

        <div className="flex flex-col gap-4">
          {jobs.map((job) => (
            <div
              key={`${job.source}-${job.external_id}`}
              onDoubleClick={() => {
                if (job.apply_target) window.open(job.apply_target, "_blank");
              }}
              className="bg-white rounded-2xl shadow-md p-6 cursor-pointer"
              title="Double-click to view the official job posting"
            >
              <h2 className="text-lg font-semibold text-[#1F3D2B]">{job.title}</h2>
              <p className="text-gray-600">{job.company} — {job.location}</p>
              <p className="text-xs text-gray-400 mt-1">Source: {job.source}</p>
              <p className="text-sm text-gray-700 mt-3 line-clamp-3">
                {job.description}
              </p>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleGenerateResume(job.id);
                }}
                onDoubleClick={(e) => e.stopPropagation()}
                disabled={generatingId === job.id}
                className="mt-4 bg-[#1F3D2B] text-white font-semibold rounded-full px-6 py-2 hover:opacity-90 disabled:opacity-50"
              >
                {generatingId === job.id ? "Generating..." : "Generate Resume"}
              </button>
            </div>
          ))}
        </div>
      </div>
      </main>
    </div>
  );
}