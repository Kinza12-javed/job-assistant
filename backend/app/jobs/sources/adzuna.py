# adzuna.py ka kaam sirf itna hai: Adzuna API se raw data lena aur usay ek plain dictionary ki shakal mein saaf kar dena — jisme keys wahi hain jo models.py ke Job (SQLAlchemy) model ke column names se match karti hain:

import httpx
from app.core.config import settings


# Adzuna API se jobs mangwane wala function
# keyword + location + country se search karta hai aur jobs ki list (dict format mein) return karta hai
async def search_adzuna(keyword: str, location: str, country: str = "us"):
    # Adzuna API ka search endpoint URL (country ke hisaab se, jaise "us", "gb")
    url = f"https://api.adzuna.com/v1/api/jobs/{country}/search/1"

    # URL ke sath jane wale search parameters (params dictionary batata hai API ko exact kya search karna hai )
    params = {
        "app_id": settings.adzuna_app_id,
        "app_key": settings.adzuna_app_key,
        "what": keyword,
        "where": location,
        "results_per_page": 20,
        "content-type": "application/json",
    }

    # API ko request bhejte hain, 15 sec timeout ke sath (Timeout = zyada se zyada kitna wait karna hai poore response ke liye, warna cancel kar do)

    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params, timeout=15.0)

    # agar response status 200 (success) nahi hai to khali list return kar do
    if response.status_code != 200:
        return []

    # response ko JSON se Python dict/list mai convert karte hain
    data = response.json()

    jobs = []
    # API ke response mai "results" key ke andar jobs ki list hoti hai
    for item in data.get("results", []):
        # har job ka zaroori data nikal kar apne format (dict) mein daal rahe hain
        jobs.append({
            "external_id": str(item.get("id")),
            "title": item.get("title", ""),
            "company": item.get("company", {}).get("display_name", "Unknown"),
            "description": item.get("description", ""),
            "location": item.get("location", {}).get("display_name", ""),
            "source": "adzuna",
            "apply_type": "form",
            "apply_target": item.get("redirect_url", ""),
        })
    return jobs
