"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "../lib/config";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      setError("Invalid email or password");
      return;
    }

    router.push("/jobs");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F8F3]">
      <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-sm">
        <div className="w-10 h-10 rounded-lg bg-[#1F3D2B] flex items-center justify-center font-bold text-white mx-auto mb-4">
          J
        </div>
        <h1 className="text-2xl font-bold text-[#1F3D2B] mb-6 text-center">
          Login
        </h1>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-[#1F3D2B]"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-[#1F3D2B]"
          />
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            className="bg-[#1F3D2B] text-white font-semibold rounded-full py-2 mt-2 hover:opacity-90"
          >
            Login
          </button>
        </form>
        <p className="text-sm text-center text-gray-500 mt-4">
          Don't have an account?{" "}
          <a href="/signup" className="text-[#1F3D2B] font-semibold underline">
            Sign Up
          </a>
        </p>
      </div>
    </div>
  );
}