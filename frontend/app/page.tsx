"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "./lib/authFetch";
import { API_URL } from "./lib/config";

// Root URL ("/") ke liye koi content nahi — sirf ye check karta hai user
// logged in hai ya nahi, aur seedha sahi jagah bhej deta hai
export default function Home() {
  const router = useRouter();

  useEffect(() => {
    authFetch(`${API_URL}/auth/me`)
      .then((res) => {
        router.replace(res.ok ? "/jobs" : "/login");
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  return <p className="p-8 text-gray-500">Loading...</p>;
}
