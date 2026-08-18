import httpx
from app.core.config import settings

async def search_jsearch(keyword: str, location: str, country: str = "pk"):
    url = "https://jsearch.p.rapidapi.com/search-v2"
    params = {
        "query": f"{keyword} in {location}",
        "page": "1",
        "num_pages": "1",
        "country": country,
    }
    headers = {
        "X-RapidAPI-Key": settings.jsearch_api_key,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    }

    async with httpx.AsyncClient() as client:
        response = await client.get(url, params=params, headers=headers, timeout=15.0)

    if response.status_code != 200:
        print(f"JSearch error: status {response.status_code}, response: {response.text}")
        return []

    data = response.json()
    jobs = []
    for item in data.get("data", {}).get("jobs", []):
        jobs.append({
            "external_id": str(item.get("job_id")),
            "title": item.get("job_title", ""),
            "company": item.get("employer_name", "Unknown"),
            "description": item.get("job_description", ""),
            "location": item.get("job_city", "") or item.get("job_country", ""),
            "source": "jsearch",
            "apply_type": "form",
            "apply_target": item.get("job_apply_link", ""),
        })
    return jobs