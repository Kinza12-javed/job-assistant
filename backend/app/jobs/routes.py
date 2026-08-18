# SEARCH + SAVE flow — jab user "/jobs?keyword=...&location=...&country=..." par GET request bhejta hai
#         │
#         ▼
# ① search_jobs(keyword, location, country, db)   [routes.py] → main coordinator
#         │
#         ├─▶ ② search_adzuna(keyword, location, country)   [adzuna.py] → Adzuna API se jobs mangwata hai
#         │
#         ├─▶ ③ search_jsearch(keyword, location, country)  [jsearch.py] → JSearch API se jobs mangwata hai
#         │
#         (Note: ② aur ③ yahan ek ke baad ek await ho rahe hain — parallel/gather nahi,
#          isliye dono sequentially chalte hain, ek khatam hoga tabhi dusra shuru hoga)
#         │
#         ▼
# ④ all_jobs = adzuna_jobs + jsearch_jobs        → dono APIs ki jobs ek list mein jama
#         │
#         ▼
# ⑤ har job ke liye loop:
#         ├─▶ make_hash(description)              [routes.py] → description ka SHA-256 hash banata hai
#         │        (taake baad mein pata chal sake ke job ki details change hui ya nahi)
#         │
#         ├─▶ DB mein check karta hai (external_id + source se) ke ye job pehle se maujood hai kya
#         │
#         ├─▶ agar maujood hai → existing row ke title/description/hash update kar deta hai
#         ├─▶ agar nahi hai    → naya Job row banata hai aur db.add() se session mein daal deta hai
#         │
#         ▼
# ⑥ db.commit()          → sari changes (updates + naye rows) database mein permanently save
# ⑦ db.refresh(job)      → har job ko DB se dobara load karta hai (taake naye id waghera mil jayein)
#         │
#         ▼
# ⑧ return saved_jobs    → sari saved/updated jobs (DB rows) response mein wapas bhej di jati hain
#
# Chain: search_jobs → [search_adzuna → search_jsearch] → hash+upsert loop → commit → refresh → return

import asyncio
import hashlib
from datetime import datetime
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.jobs.models import Job
from app.jobs.sources.adzuna import search_adzuna
from app.jobs.sources.jsearch import search_jsearch

router = APIRouter(prefix="/jobs", tags=["jobs"])


# ⑤: description ka hash banata hai (change-detection ke liye)
def make_hash(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()


# page load par (bina kisi search ke) sirf DB mein jo jobs pehle se saved hain
# wahi turant dikha dete hain — koi external API call nahi hoti, isliye ye instant hai
@router.get("/recent")
def get_recent_jobs(limit: int = Query(20), db: Session = Depends(get_db)):
    return db.query(Job).order_by(Job.fetched_at.desc()).limit(limit).all()


@router.get("")
async def search_jobs(
    keyword: str = Query(...),
    location: str = Query(...),
    country: str = Query("us"),
    db: Session = Depends(get_db),
):
    # ② + ③: dono sources se jobs ek sath (parallel) mangwana — asyncio.gather() dono
    # requests ko ek sath fire karta hai, total time sabse slow wale API jitna lagta hai
    # (pehle sequential tha: ek khatam hone ka wait karke dusra shuru hota tha)
    adzuna_jobs, jsearch_jobs = await asyncio.gather(
        search_adzuna(keyword, location, country),
        search_jsearch(keyword, location, country),
    )
    # ④: dono lists combine
    all_jobs = adzuna_jobs + jsearch_jobs

    saved_jobs = []
    # ⑤: har job ko DB mein save/update karna (upsert)
    for job_data in all_jobs:
        job_hash = make_hash(job_data["description"])

        # external_id + source se check karo ke ye job pehle se DB mein hai kya
        existing = db.query(Job).filter(
            Job.external_id == job_data["external_id"],
            Job.source == job_data["source"]
        ).first()

        if existing:
            # pehle se hai to bas details update kar do
            existing.description_hash = job_hash
            existing.title = job_data["title"]
            existing.description = job_data["description"]
            existing.fetched_at = datetime.utcnow()
        else:
            # nahi hai to naya row bana kar session mein add karo
            existing = Job(**job_data, description_hash=job_hash)
            db.add(existing)

        saved_jobs.append(existing)

    # ⑥: sari changes ek sath database mein commit
    db.commit()
    # ⑦: har job ko DB se refresh karo (auto-generated fields jaise id lene ke liye)
    for job in saved_jobs:
        db.refresh(job)

    # ⑧: saved jobs wapas bhej do
    return saved_jobs
