// authenticated backend calls ke liye fetch wrapper — agar access_token expire ho gaya ho
// (401 milta hai), to pehle /auth/refresh call kar ke naya token le leta hai, phir wahi
// original request EK dafa dobara try karta hai. Refresh fail ho to original 401 wapas de deta hai.

import { API_URL } from "./config";


export async function authFetch(input: string, init:
  
  RequestInit = {}): Promise<Response> {

  const options: RequestInit = { ...init, credentials: "include" };

  let res = await fetch(input, options);

  if (res.status === 401) {
    const refreshRes = await fetch(`${API_URL}/auth/refresh`, {

      // POST = "kuch kaam karo / naya kuch banao" (jaise login, signup, refresh)
      method: "POST",

      // redentials: "include" likhne ka matlab hai: "is request ke sath meri cookies (access_token, refresh_token) bhi bhej do.
      credentials: "include",  
    });

    if (refreshRes.ok) {
      res = await fetch(input, options);
    }
  }

  return res;
}
