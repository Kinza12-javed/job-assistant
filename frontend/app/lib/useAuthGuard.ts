"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "./authFetch";
import { API_URL } from "./config";

// Har protected page (jobs, profile, resumes/[id], history) ye hook call karti hai.
// Ye page ka koi bhi content dikhne, ya koi bhi data fetch hone se PEHLE /auth/me
// check karta hai. Agar valid session nahi hai (401, refresh bhi fail), to seedha
// /login par bhej deta hai. Jab tak check chal raha hai, "checking" true rehta hai —
// page ko isi waqt tak apna asal content/data-fetch rokna chahiye.
export function useAuthGuard() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

//   useAuthGuard()
//     │
//     ▼
// authFetch("/auth/me") call hota hai
//     │
//     ▼
// authFetch ke andar: pehli baar fetch("/auth/me") try hota hai
//     │
//     ├─── 200 OK mila → seedha wahi response wapas → useAuthGuard: checking = false
//     │
//     └─── 401 mila → authFetch khud "/auth/refresh" try karta hai
//               │
//               ├─── refresh kaamyab → "/auth/me" DOBARA try hota hai → agar ab 200 mile → checking = false
//               │
//               └─── refresh fail → purana 401 hi wapas → useAuthGuard: router.replace("/login")


  useEffect(() => {
    let cancelled = false;

    authFetch(`${API_URL}/auth/me`)
      .then((res) => {
        if (cancelled) return;
        if (!res.ok) {
          router.replace("/login");
        } else {
          setChecking(false);
        }
      })
      .catch(() => {
        if (!cancelled) router.replace("/login");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return checking;  // checking ek switch/flag hai — true matlab "abhi check ho raha hai, page ruk jao
}
