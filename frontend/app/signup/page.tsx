"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "../lib/config";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const signupRes = await fetch(`${API_URL}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!signupRes.ok) {
      const data = await signupRes.json();
      setError(data.detail || "Signup failed");
      return;
    }

    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email, password }),
    });

    if (loginRes.ok) {
      router.push("/jobs");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F8F3]">
      <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-sm">
        <div className="w-10 h-10 rounded-lg bg-[#1F3D2B] flex items-center justify-center font-bold text-white mx-auto mb-4">
          J
        </div>
        <h1 className="text-2xl font-bold text-[#1F3D2B] mb-6 text-center">
          Create Account
        </h1>
        <form onSubmit={handleSignup} className="flex flex-col gap-4">
          <input
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:border-[#1F3D2B]"
          />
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
            Sign Up
          </button>
        </form>
        <p className="text-sm text-center text-gray-500 mt-4">
          Already have an account?{" "}
          <a href="/login" className="text-[#1F3D2B] font-semibold underline">
            Login
          </a>
        </p>
      </div>
    </div>
  );
}